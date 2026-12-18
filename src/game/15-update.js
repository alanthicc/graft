// ---------- update ----------
// LEECH siphon tuning reads TUNE (Q3 test panel; defaults in 00-core.js).
function update(dt) {
  t += dt;
  if (state !== 'play' && typeof leechVortexStop === 'function') leechVortexStop();
  if (frozen()) return;
  if (hitStop > 0) { hitStop -= dt; return; }
  stateT += dt;
  panUpdate(dt);
  attractTick(dt); continueTick(dt);
  if (state === 'ending' || state === 'credits') { updateTalk(dt); updateEnding(dt); updateParts(dt); flash = Math.max(0, flash - dt); shake = Math.max(0, shake - dt * 1.5); return; }
  if (state === 'gallery') { galleryTick(dt); return; }
  if (state === 'hangar') { hangarTick(dt); return; }
  if (talk) { updateTalk(dt); stageIntroTick(dt); return; }
  for (let i = waves.length - 1; i >= 0; i--) if ((waves[i].t += dt) >= waves[i].life) waves.splice(i, 1);
  // speed: fast cruise, eases off for bosses, surges when the stage is cleared
  const fastBio = bioLook && stageN === 2;   // Dec 12 fast pass (Pat: "Need it more frenetic. Fast"): the bio stage cruises 1.5x faster
  // Dec 16 authored scroll breathing (Pat): traditional set-piece ramps, not constant variation.
  // Bio hushes ease toward 300 for dread; the Admiral run-in (75.8-89.8) surges to 470; cruise stays
  // 420. Boss speed and its existing ramp are untouched. The slower non-boss ramp makes each change
  // read as momentum over a couple of seconds, and scroll never moves enemy bullets or aimed fire.
  const bioScroll = fastBio && state === 'play' && !bossRef && !victory;
  const bioRunIn = bioScroll && stageT >= 75.8 && stageT < 89.8;
  const vT = state === 'clear' ? 520 : state === 'play' ? (victory ? 330 : bossRef ? (fastBio ? 260 : 185) : bioScroll ? (popQuietT > 0 ? 300 : bioRunIn ? 470 : 420) : fastBio ? 420 : 280) : state === 'paused' ? 0 : 70;
  scrollV += (vT - scrollV) * Math.min(1, dt * (bioScroll ? 0.55 : 1.6));
  scroll += scrollV * dt;
  // the sky turns from dawn to the hive's red light as the boss closes in, and back once it is beaten
  const moodT = state === 'play' || state === 'paused' ? (stageN === 1 ? clamp((stageT - 8) / 89, 0, 1) : bossRef ? 1 : clamp((stageT - (TIMELINE[TIMELINE.length - 1][0] - 41)) / 38, 0, 1)) : 0;   // v45 (Pat): Stage 1 reddens steadily over the level, no jump at the Halberd Fleet; v46: other stages redden over the last 38 s before their boss
  skyMood += (moodT - skyMood) * Math.min(1, dt * 0.5);
  if (state === 'play') updateLaunch(dt); else if (state !== 'paused') launch = null;
  if (banner) { banner.t += dt; if (banner.t > banner.dur) banner = null; }
  stageIntroTick(dt);
  if (toast) { toast.t += dt; if (toast.t > 2.8) toast = null; }
  shake = Math.max(0, shake - dt * 1.5); flash = Math.max(0, flash - dt); updateOvergrowthFx(dt); updateResults();
  if (streakT > 0 && state === 'play') { streakT -= dt; if (streakT <= 0) endStreak(); }
  // Dec 10 (Pat): chain decay — the chain leaks one step at a time if you stop grafting or releasing
  if (chainT > 0 && chain > 0 && state === 'play') { const prevChainT = chainT; chainT -= dt; if (prevChainT > 1 && chainT <= 1 && chainT > 0) sfx.chainWarn(); if (chainT <= 0) { chain--; sfx.chainDown(); popup(player.x, player.y - 40, 'CHAIN -1', '#ff8f8f'); chainT = chain > 0 ? chainTime() : 0; } }
  if (stageStats && state === 'play') {
    stageStats.chain = Math.max(stageStats.chain, chain); stageStats.t += dt;
    // the guardian's clock runs from the end of its intro to its death
    if (bossRef && bossRef.guardian && !bossRef.dead && !bossRef.dying && bossRef.phase !== 'enter' && !(cine && cine.t < CINE_LEN)) stageStats.bossT = (stageStats.bossT || 0) + dt;
    if (bossRef && bossRef.type === 'biomid' && !bossRef.dead && !bossRef.dying && (bossRef.tt || 0) > 0) stageStats.wardenT = (stageStats.wardenT || 0) + dt;   // bio Stage 2: the Warden's clock for the tally
    if (bossRef && bossRef.type === 'ossuary' && bossRef.mid && !bossRef.dead && !bossRef.dying && bossRef.phase !== 'enter') stageStats.ossT = (stageStats.ossT || 0) + dt;   // Dec 14: the Ossuary as the bio mid-boss
  }
  updateAtk(dt); goalTick();
  for (let i = 0; i < 3; i++) ringRot[i] += RING_SPIN[i] * dt;
  if (menuBg()) { updateParts(dt); return; }

  for (let i = delayed.length - 1; i >= 0; i--) { delayed[i].t -= dt; if (delayed[i].t <= 0) { const fn = delayed[i].fn; delayed.splice(i, 1); fn(); } }
  if (state === 'play' || state === 'clear') bgT += dt;
  s4Tick(dt);
  if (state === 'play') escortTick(dt);   // v36: a light stream of fodder during the mid-bosses
  if (state === 'play' && practice && practice.kind === 'mid') practiceMidTick(dt);
  if (state === 'play' && practice && practice.kind === 'wave') practiceWaveTick(dt);
  bioPopcornTick(dt);   // fast pass: popcorn divers between the bio stage's waves (11a2)
  if (state === 'play' && !holdTimeline) { if (!tlWait(dt)) stageT += dt; while (evIdx < TIMELINE.length && TIMELINE[evIdx][0] <= stageT) TIMELINE[evIdx++][1](); }
  if (relHeld) { relHeldT += dt; if (!relDone && relHeldT >= 0.4) { relDone = true; release(true); } }
  updatePlayer(dt); updateOgReady(dt); updateLesson(dt);
  updateShots(dt);
  const pace = heatPace();
  for (const e of enemies) { e.update(e, e.boss || e.part ? dt * (e.rage ? ragePace(e) : 1) * heatBossPace() : dt * pace); rageTick(e, dt); if (e.flashT > 0) e.flashT -= dt; kickDecay(e, dt); }
  rigTick();   // rigged hulls bank and swing their cloth and chains (09e-rig.js; nothing without e.rig)
  heatTick(dt);
  hitEnemies();
  updateEnemyBullets(dt);
  updateParts(dt); updateWrecks(dt); updateSacBurst(dt); updateSunfall(dt);
  updateBuds(dt); updateHazards(dt); updateCine(dt); updateFlesh(dt); updateSteal(dt); updateStealSeeds(dt); updateMut(dt); updateRival(dt); updateBloom(dt); updateBuzz(dt); updateBossVoice();
  enemies = enemies.filter(e => !e.dead && !e.gone);
  flashSafety(dt);   // v45: no bullets and no deaths under a white-out
  if (state === 'play' && lives <= 0 && !player.alive && player.respawn <= 0) gameOver();
}

// Dec 15 LEECH rework (#11, Pat via Claude): no plate scaling, no stored meter. Between grafts LEECH fires
// only the shared twin base shot, like every gun at 0-5 plates (Pat Dec 15); the act of grafting opens a
// frenzy window (~1.0 s, 1.5x in Focus), each new graft refreshes it and deepens the chain to depth 3.
// Signature damage x2.5 / x3.25 / x4 on the 1.5 mid-tier budget and the shot itself changes. On lapse the
// depth steps down one (0.5 s tail) instead of cliff-resetting. Focus is SIPHON (Pat Dec 15): pink seeds
// near the Hunter curve in toward her (updateEnemyBullets), trading frenzy damage for more grafts.
let leechDepth = 0, leechFrenzyT = 0;
let leechVortexOn = false, leechVortexT = 0, leechInhaleT = 0, leechInhaleCd = 0, leechVortexOutT = 0, leechCatchCd = 0, leechGulpT = 0, leechLoad = 0;
const leechOn = () => wpnOn() && bioWpn === 5;
const leechSiphonOn = () => leechOn() && focusing && player.alive && state === 'play' && !victory;
function leechVortexStop() {
  leechVortexOn = false; leechVortexT = 0; leechInhaleT = 0; leechVortexOutT = 0; leechGulpT = 0; leechLoad = 0;
  if (typeof leechHum === 'function') leechHum(false);
}
function leechVortexTick(dt) {
  leechInhaleCd = Math.max(0, leechInhaleCd - dt); leechCatchCd = Math.max(0, leechCatchCd - dt); leechGulpT = Math.max(0, leechGulpT - dt);
  if (!leechSiphonOn()) {
    // Focus release exhales for 0.2 s; death, victory, weapon change and non-play remain hard stops.
    if (leechVortexOn && leechOn() && player.alive && state === 'play' && !victory && !focusing) {
      leechVortexOn = false; leechInhaleT = 0; leechVortexOutT = 0.2; leechLoad = 0; leechHum(false);
    } else if (leechVortexOutT > 0 && leechOn() && player.alive && state === 'play' && !victory && !focusing) {
      leechVortexT += dt; leechVortexOutT = Math.max(0, leechVortexOutT - dt);
    } else leechVortexStop();
    return;
  }
  if (!leechVortexOn) {
    if (leechVortexOutT <= 0) leechVortexT = 0;
    leechVortexOutT = 0;
    if (leechInhaleCd <= 0) { leechInhaleT = 0.25; leechInhaleCd = 0.65; leechInhaleSfx(); }
  }
  leechVortexOn = true; leechVortexT += dt; leechInhaleT = Math.max(0, leechInhaleT - dt);
  leechHum(true);
}
function leechCatchSpark(b) {
  if (leechCatchCd > 0) return;
  leechCatchCd = 0.06;
  const dx = player.x - b.x, dy = player.y - b.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  for (let i = -1; i <= 1; i++) parts.push({ x: b.x - uy * i * 3, y: b.y + ux * i * 3, vx: ux * (150 + Math.abs(i) * 25) - uy * i * 18, vy: uy * (150 + Math.abs(i) * 25) + ux * i * 18, life: 0.16, max: 0.16, size: 2, kind: 'spark', color: '#e0b0ff' });
}
function leechFrenzy(x, y) {
  if (!leechOn() || !player.alive) return;
  const was = leechDepth;
  if (leechVortexOn) leechGulpT = 0.2;   // beauty pass: the siphon visibly swallows a graft
  leechDepth = leechFrenzyT > 0 ? Math.min(3, leechDepth + 1) : 1;
  leechFrenzyT = TUNE.frenzyWindow * (focusing ? 1.5 : 1);
  // 3-4 soft globes arc from the grafted bullet into the muzzles, pink fading to violet (beautify, #11);
  // no spark spray. Drawn by drawParts with the shared weapon glow sprite.
  const n = leechDepth >= 3 ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const sd = i % 2 ? 1 : -1;
    parts.push({ kind: 'leechmote', x, y, sx: x, sy: y, sd, ph: i * 1.7, vx: 0, vy: 0, life: 0.35, max: 0.35, size: 11 + leechDepth * 2 });
  }
  // depth tell without text (Claude #11: no mid-fight toasts): a brief white muzzle flash on each step up,
  // and the frenzy tone already steps pitch with depth
  if (leechDepth > was) for (const sd of [-1, 1]) {
    parts.push({ x: player.x + sd * 9, y: player.y - 46, vx: 0, vy: 0, life: 0.12, max: 0.12, size: 6 + leechDepth * 2, kind: 'muzzle', color: '#ffffff', fa: 0.8 });
    if (leechDepth >= 3) parts.push({ x: player.x + sd * 9, y: player.y - 46, vx: 0, vy: 0, life: 0.12, max: 0.12, size: 10, kind: 'muzzle', color: '#e0b0ff', fa: 0.8, wait: 0.06 });
  }
  if (gate('leechFrenzy', 90)) tone(620 + leechDepth * 180, 0.09, 'sawtooth', 0.03, 1.6);
}
function leechTick(dt) {
  leechVortexTick(dt);
  if (!leechOn() || !player.alive || state !== 'play') { leechDepth = 0; leechFrenzyT = 0; return; }
  if (leechFrenzyT > 0) { leechFrenzyT -= dt; if (leechFrenzyT <= 0) { leechDepth--; leechFrenzyT = leechDepth > 0 ? 0.5 : 0; } }
}
function updatePlayer(dt) {
  const p = player;
  fullGlow = Math.max(0, fullGlow - dt); if (fullShown && graftCount() < 36) fullShown = false;
  focusing = !!(keys.focus || touchFocus || padFocus);
  leechTick(dt);
  hvK = focusing ? Math.min(1, hvK + dt * 5) : Math.max(0, hvK - dt * 5);   // straight there in a fifth of a second, then holds: no bounce
  shellK += ((focusing ? 0.74 : 1) - shellK) * Math.min(1, dt * 10);
  updateFold(dt);
  updateGraftFeel(dt);
  for (const ring of rings) for (const g of ring) if (g) {
    if (g.fly > 0) {
      const was = g.fly, clampAt = GRAFT_FLY * (1 - GRAFT_REACH);
      g.fly = Math.max(0, g.fly - dt);
      if (was > clampAt && g.fly <= clampAt) graftClamp(g);
      if (g.fly === 0) { const [x, y] = slotPos(g.ring, g.slot); spark(x, y, 3, '#eaffef', 50); graftSeat(g); }
    }
    else { const was = g.age; g.age += dt; if (was < RIPE_TIME && g.age >= RIPE_TIME) { const [x, y] = slotPos(g.ring, g.slot); spark(x, y, 3, '#ffcf7a', 60); if (gate('ripe', 90)) tone(1320, 0.06, 'sine', 0.025); } }
  }
  updateScorch(dt); updateVines(dt);
  if (!p.alive) {
    p.respawn -= dt;
    if (lives > 0 && p.respawn <= 0 && state === 'play') { Object.assign(p, { alive: true, x: 180, y: H + 30, inv: 2.6, enter: 0.7 }); eBullets.length = 0; }
    touchDX = touchDY = 0; return;
  }
  p.inv = Math.max(0, p.inv - dt); p.invRing = Math.max(0, (p.invRing || 0) - dt); p.fireCd -= dt;
  if (victory) { updateVictory(p, dt); touchDX = touchDY = 0; return; }
  if (state === 'clear') { p.roll = 0; p.spin = 0; if (stateT > 1.2) p.y -= (60 + stateT * 220) * dt; touchDX = touchDY = 0; return; }
  if (p.enter > 0) { p.enter -= dt; if (launch && launch.t < 3) launchMove(p, dt); else p.y += (560 - p.y) * Math.min(1, dt * 5); touchDX = touchDY = 0; return; }
  let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  if (mx && my) { mx *= 0.7071; my *= 0.7071; }
  if (attract) [mx, my] = autoPilot(p);
  if (!mx && !my) { mx = padAx; my = padAy; }
  const weight = (1 - 0.08 * ringsStarted()) * vineSlow();
  const fsp = SHIP_FOCUS[SHIP] || 0.45;   // Dec 3: each ship focuses at its own speed
  const sp = 215 * (focusing ? fsp : 1) * weight;
  const tk = (focusing ? fsp / 0.9 : 1) * weight;
  const bx0 = p.x;
  p.x += mx * sp * dt + clamp(touchDX * tk, -36, 36); p.y += my * sp * dt + clamp(touchDY * tk, -36, 36);
  touchDX = touchDY = 0;
  p.x = clamp(p.x, fieldL() + 10, fieldR() - 10); p.y = clamp(p.y, 90, H - 14);   // Dec 13: the bio stage's wider field
  vesselTouch(p, dt);   // Stage 4's vessel walls and valves (16g)
  // the ship rolls into a sideways slide and levels out when it stops
  p.bank = (p.bank || 0) + (clamp((p.x - bx0) / Math.max(dt, 1e-3) / 150, -1, 1) - (p.bank || 0)) * Math.min(1, dt * 11);   // v36: harder and quicker into the bank
  if (state === 'play' && p.fireCd <= 0) {
    p.fireCd = 0.07;
    const sp2 = newLook ? (focusing ? 4 : 9) : focusing ? 3 : 6;   // Dec 11: the NEW LOOK stage tries a heavier main shot (19-draw-shots.js)
    const sy = infShip ? 50 : 14;   // the infected ship's guns sit up its nose, beside the prongs' roots
    const svy = bioLook ? -1000 : -760;   // fast pass: the bio stage's main shot travels faster (same damage and rate)
    shots.push({ x: p.x - sp2, y: p.y - sy, vy: svy, dmg: 1 });
    shots.push({ x: p.x + sp2, y: p.y - sy, vy: svy, dmg: 1 });
    fireArray(p);
    p.fireT = t;   // Dec 12: the hunter ship (bio Stage 2) draws its own flashes at its two prong barrels (17d-hunter.js)
    if (!(bioLook && artOk('hb0_p0'))) parts.push({ x: p.x, y: p.y - (infShip ? 54 : 16), vx: 0, vy: 0, life: 0.09, max: 0.09, size: (focusing ? 9 : 6) * (newLook ? 1.35 : 1), kind: 'muzzle', color: '#d8fff0' });   // Dec 10 (Pat): a muzzle flash at the nose each volley, bigger on Focus, so the gun reads as firing hard
    sfx.shot();
  }
}
// The firing array grows with the graft, to make up for the weight of the shell:
// 6+ seeds add wing guns, 18+ a wider pair, 30+ a heavy centre lance, ripe seeds no longer fire needles (Q5).
// Focus pulls the spread in tight.
function fireTier() { const n = graftCount(); return n >= 30 ? 3 : n >= 18 ? 2 : n >= 6 ? 1 : 0; }
function angShot(x, y, a, dmg, kind) { shots.push({ x, y, vx: Math.sin(a) * 760, vy: -Math.cos(a) * 760, dmg, kind }); }
// Dec 3 (Pat, batch item 6): each ship has its own graft-tier guns, at equal damage per volley. The base gun and the
// Q5: no ripe needles. Lancer: wide fan pinching tight on focus, lance down the middle.
// Pike (the Gull's gun, kept when the Pike took its place): narrow, heavy talon bolts packed close together, and on focus they all merge into one spear that pierces.
function lancerGuns(p, tier) {
  const fk = focusing ? 0.3 : 1;
  if (tier >= 1) for (const sd of [-1, 1]) angShot(p.x + sd * 11 * (focusing ? 0.6 : 1), p.y - 2, sd * 0.15 * fk, 0.5, 'wing');
  if (tier >= 2 && p.vol % 2 === 0) for (const sd of [-1, 1]) angShot(p.x + sd * 7, p.y - 6, sd * 0.34 * fk, 0.5, 'wing');
  if (tier >= 3 && p.vol % 2 === 1) shots.push({ x: p.x, y: p.y - 22, vy: -900, dmg: 1.6, kind: 'lance' });
}
function gullGuns(p, tier) {
  // the same damage this volley would deal: 1 from the first tier, 1 every other volley from the second, 1.6 on the others from the third
  const dm = (tier >= 1 ? 1 : 0) + (tier >= 2 && p.vol % 2 === 0 ? 1 : 0) + (tier >= 3 && p.vol % 2 === 1 ? 1.6 : 0);
  if (!dm) return;
  if (focusing) { shots.push({ x: p.x, y: p.y - 24, vy: -1000, dmg: dm, kind: 'spear', pierce: true, done: [], charged: pkSpear(p, p.x, p.y - 24) }); return; }
  if (tier >= 1) for (const sd of [-1, 1]) shots.push({ x: p.x + sd * 4, y: p.y - 10, vy: -820, dmg: 0.5, kind: 'talon' });
  if (tier >= 2 && p.vol % 2 === 0) for (const sd of [-1, 1]) angShot(p.x + sd * 9, p.y - 4, sd * 0.035, 0.5, 'talon');
  if (tier >= 3 && p.vol % 2 === 1) shots.push({ x: p.x, y: p.y - 22, vy: -900, dmg: 1.6, kind: 'lance' });
}
// Dec 3 (Pat): the Halo's lock-on gun. Its graft-tier shots are slim darts that steer onto an open weak point (a
// part that can be hurt now, ahead of the body it sits on) wherever you are, so you can dodge freely; each dart is
// weaker, 40% less damage per volley than the other ships (it was a quarter; autopilot runs showed it
// still beat guardians faster than the Lancer). Open, they spread across targets; on focus they all lock onto one.
const LOCK_K = 0.6, SPREAD_K = 0.5;   // Dec 4 (Pat): open darts reach everything on screen, so they hit softer than focus
function lockScore(e, x, y) {
  if (e.dead || e.dying || e.invuln || e.needRelease || e.under || e.y < -10 || e.y > H - 30 || e.x < fieldL() - 10 || e.x > fieldR() + 10) return -1;
  if (typeof cineLocked === 'function' && cineLocked(e)) return -1;
  const d = Math.hypot(e.x - x, (e.y - y) * 0.8) + 20;
  return (e.part ? 2.2 : 1) * (e.boss || e.big ? 1.4 : 1) * (e.armor ? 0.4 : 1) / d;
}
function lockTarget(x, y) {
  let best = null, bs = 0;
  for (const e of enemies) { const s = lockScore(e, x, y); if (s > bs) { bs = s; best = e; } }
  return best;
}
let lockOn = null, lockT = 0;   // the focused lock (drawn as a reticle)
// Dec 4 (Pat): open, the darts spread over everything on screen; only focus piles them onto one target. Each open
// dart takes the best target that the fewest darts in flight are already chasing.
function lockClaims() { const m = new Map(); for (const s of shots) if (s.kind === 'lock' && s.tg && !s.hit) m.set(s.tg, (m.get(s.tg) || 0) + 1); return m; }
function spreadTarget(x, y, m) {
  let best = null, bs = 0;
  for (const e of enemies) { const sc = lockScore(e, x, y); if (sc <= 0) continue; const v = sc / (1 + 3 * (m.get(e) || 0)); if (v > bs) { bs = v; best = e; } }
  if (best) m.set(best, (m.get(best) || 0) + 1);
  return best;
}
function lockShot(p, x, y, a, dmg, m) {
  const tg = m ? spreadTarget(x, y, m) : lockOn;
  shots.push({ x, y, vx: Math.sin(a) * 600, vy: -Math.cos(a) * 600, dmg, kind: 'lock', tg, spread: !!m, life: 1.3, hold: !m && tg ? gHold : 0 });
}
function haloGuns(p, tier) {
  const k = focusing ? LOCK_K : SPREAD_K, m = focusing ? null : lockClaims();
  if (tier >= 1) for (const sd of [-1, 1]) lockShot(p, p.x + sd * 12, p.y - 4, sd * 0.5, 0.5 * k, m);
  if (tier >= 2 && p.vol % 2 === 0) for (const sd of [-1, 1]) lockShot(p, p.x + sd * 18, p.y + 2, sd * 1.0, 0.5 * k, m);
  if (tier >= 3 && p.vol % 2 === 1) lockShot(p, p.x, p.y - 22, 0, 1.6 * k, m);
}
// Dec 3 (Pat): the Mantis's Shears, a gun for flying in close. Open: a fan of blade shards that die out after about a
// third of the screen and hit harder the closer they strike (x1.6 at the muzzle down to x0.4 at the end of their
// reach, so x1 on average). Focus: the blades sweep back and the gun becomes a pair of blade arcs that cross just
// ahead of the nose: a short reach, 1.5x the damage of the other ships' volleys, and they cut through everything
// they can hurt. Its close kills also pay more (pointBlank).
const SHEAR_RANGE = 210, SCYTHE_REACH = 86;
// Dec 6 balance pass: two full-damage scythes that pierce gave the Mantis twice anyone's boss damage (and still 1.4x when
// the aim wanders), so each scythe now carries three quarters of a volley: 1.5x the others, the price of flying close
const SCYTHE_K = 0.75;
function shearShot(x, y, a, dmg) { const v = 720; shots.push({ x, y, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, dmg, kind: 'shear', x0: x, y0: y, life: SHEAR_RANGE / v }); }
function shearFall(s) { return 1.6 - 1.2 * clamp(Math.hypot(s.x - s.x0, s.y - s.y0) / SHEAR_RANGE, 0, 1); }
function mantisGuns(p, tier) {
  const dm = (tier >= 1 ? 1 : 0) + (tier >= 2 && p.vol % 2 === 0 ? 1 : 0) + (tier >= 3 && p.vol % 2 === 1 ? 1.6 : 0);
  if (!dm) return;
  if (focusing) {
    for (const sd of [-1, 1]) shots.push({ x: p.x + sd * 13, y: p.y - 14, vx: -sd * 150, vy: -560, dmg: dm * SCYTHE_K, kind: 'scythe', sd, pierce: true, done: [], life: SCYTHE_REACH / 560, max: SCYTHE_REACH / 560 });
    return;
  }
  const n = tier >= 2 ? 6 : 5, wob = p.vol % 2 ? 0.05 : -0.05;
  for (let k = 0; k < n; k++) { const a = (k / (n - 1) - 0.5) * 1.15 + wob; shearShot(p.x + a * 12, p.y - 8, a, dm / n); }
}
// the scythe arcs cut along their whole width, through everything they can hurt, once each, and stop at a shield
function scytheHits(s, blocked) {
  for (const e of enemies) {
    if (e.dead || e.dying || e.y < -20 || s.done.includes(e)) continue;
    if (!(hitsBox(e, s.x, s.y, 4) || hitsBox(e, s.x - 7, s.y + 3, 4) || hitsBox(e, s.x + 7, s.y + 3, 4))) continue;
    if (blocked(e)) { if (e.thru) { vaultScratch(e, s.x, s.y); continue; } if (!passOver(e, blocked)) { s.hit = true; sfx.ping(); parts.push({ x: s.x, y: s.y, vx: rand(-60, 60), vy: 60, life: 0.15, max: 0.15, size: 2, kind: 'spark', color: '#9fffd4' }); return; } continue; }
    s.done.push(e); damage(e, (e.armor ? 0.5 : 1) * s.dmg, 1); hitKick(e, 0, -0.9, s.x, s.y);   // a focused shot: half into armour, like the spear
    parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.1, max: 0.1, size: 6, kind: 'muzzle', color: '#d8fff0' });
  }
}
function updateLock(dt) {
  if (gunIdx() !== 2 || !focusing || !player.alive || (state !== 'play' && state !== 'hangar') || fireTier() < 1) { lockOn = null; lockT = 0; return; }
  if (!lockOn || lockScore(lockOn, player.x, player.y) < 0) { lockOn = lockTarget(player.x, player.y); lockT = 0; }
  lockT += dt;
}
function steerLock(s, dt) {
  s.life -= dt; if (s.life <= 0) { s.hit = true; return; }
  const tr = s.tr || (s.tr = []); tr.unshift(s.x, s.y); if (tr.length > 10) tr.length = 10;   // the last few points, for the drawn trail
  if (!s.tg || lockScore(s.tg, s.x, s.y) < 0) s.tg = s.spread ? spreadTarget(s.x, s.y, lockClaims()) : lockTarget(s.x, s.y);
  const spd = Math.min(820, Math.hypot(s.vx, s.vy) + 900 * dt);
  let ang = Math.atan2(s.vy, s.vx);
  const goal = s.tg ? Math.atan2(s.tg.y - s.y, s.tg.x - s.x) : -Math.PI / 2;
  let da = goal - ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
  ang += clamp(da, -9 * dt, 9 * dt);
  s.vx = Math.cos(ang) * spd; s.vy = Math.sin(ang) * spd;
}
function leechGuns(p) {
  // Depth 0: nothing here — only the shared twin base shot, like every gun at 0-5 plates (Pat Dec 15).
  // Frenzy: signature budget 1.5 x2.5 / x3.25 / x4 by depth, fired every OTHER volley at double damage
  // (fewer, bigger shots — beautify #11), so the per-volley average is unchanged. Focus (SIPHON) fires
  // the same shapes tighter at 0.6x: siphoning trades damage now for grafts and a longer frenzy next.
  const d = leechDepth;
  if (d === 0 || p.vol % 2 === 1) return;
  const B = 2 * 1.5 * (d === 1 ? 2.5 : d === 2 ? 3.25 : 4) * (focusing ? 0.6 : 1);
  const fk = focusing ? 0.6 : 1, hot = d >= 3 ? 1 : 0;
  const sh = d >= 3 ? 0.17 : d >= 2 ? 0.21 : 0.25;   // fang share; braid takes double, extras/maw their cut (sums to B)
  for (const sd of [-1, 1]) shots.push({ x: p.x + sd * 15 * fk, y: p.y - 6, vx: sd * 90 * fk, vy: -880, dmg: B * sh, kind: 'leech', sd, ph: sd * 1.7, x0: p.x + sd * 15 * fk, age: 0, depth: d, focus: focusing ? 1 : 0, hot });
  shots.push({ x: p.x, y: p.y - 18, vx: 0, vy: -920, dmg: B * sh * 2, kind: 'leech', sd: 0, ph: 0, x0: p.x, age: 0, braid: 1, depth: d, focus: focusing ? 1 : 0, hot });   // centre frenzy shot: entwining double helix (Pat Dec 15)
  if (d >= 2) for (const sd of [-1, 1]) shots.push({ x: p.x + sd * 20 * fk, y: p.y - 2, vx: sd * 190 * fk, vy: -840, dmg: B * 0.08, kind: 'leech', sd, ph: sd * 2.6, x0: p.x + sd * 20 * fk, age: 0, depth: d, focus: focusing ? 1 : 0, hot });
  if (d >= 3) shots.push({ x: p.x, y: p.y - 24, vy: -980, dmg: B * 0.16, kind: 'leechmaw', depth: d, hot: 1 });
}
function fireArray(p) {
  const tier = fireTier(), fk = focusing ? 0.3 : 1;
  p.vol = (p.vol || 0) + 1;
  const gun = gunIdx();
  if (gun === 1) gullGuns(p, tier); else if (gun === 2) haloGuns(p, tier); else if (gun === MANTIS) mantisGuns(p, tier); else if (gun === SPIRE) spireGuns(p, tier); else if (gun === 5) leechGuns(p); else lancerGuns(p, tier);
  // Q5: ripe-plate needles gone in every stage — only Ring/Overgrowth launches missiles
}
function nearestTarget(x, y, relN) {
  let best = null, bd = 1e9;
  for (const e of enemies) {
    if (e.dead || e.invuln || e.y < -10) continue;
    if (e.needRelease && !(relN >= 1)) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function updateShots(dt) {
  updateLock(dt);
  for (const s of shots) {
    if (s.kind === 'lock') steerLock(s, dt); else if (s.kind === 'leech') { s.age=(s.age||0)+dt; const amp=s.braid?6:(s.focus?3:8); s.x=(s.x0||s.x)+(s.vx||0)*s.age*(s.focus?0.55:0.25)+Math.sin(s.age*11+s.ph)*amp*Math.min(1,s.age*5);
      if (s.braid && s.depth >= 2) { s.spk = (s.spk || 0) - dt; if (s.spk <= 0) { s.spk = 0.09; parts.push({ kind: 'spark', x: s.x + (Math.random() * 2 - 1) * 3, y: s.y + 6, vx: (Math.random() * 2 - 1) * 30, vy: 90, life: 0.14, max: 0.14, size: 2, color: s.depth >= 3 ? '#ffffff' : '#e0b0ff' }); } }
    } else if (s.kind === 'shear' || s.kind === 'scythe') { s.life -= dt; if (s.life <= 0) s.hit = true; }
    s.y += s.vy * dt; if (s.vx) s.x += s.vx * dt;
  }
  shots = shots.filter(s => s.y > -20 && s.y < H + 20 && s.x > fieldL() - 20 && s.x < fieldR() + 20 && !s.hit);
  for (const s of shards) {
    s.t += dt; s.life -= dt;
    let spd = Math.hypot(s.vx, s.vy);
    if (s.t > 0.12) {
      spd = Math.min(480, spd + 900 * dt);
      let ang = Math.atan2(s.vy, s.vx);
      const tg = nearestTarget(s.x, s.y, s.relN);
      const goal = tg ? Math.atan2(tg.y - s.y, tg.x - s.x) : -Math.PI / 2;
      let da = goal - ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
      ang += clamp(da, -10 * dt, 10 * dt);
      s.vx = Math.cos(ang) * spd; s.vy = Math.sin(ang) * spd;
    } else { s.vx *= 0.9; s.vy *= 0.9; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (Math.random() < 0.5) parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.18, max: 0.18, size: 2, kind: 'spark', color: '#ffb347' });
  }
  shards = shards.filter(s => s.life > 0 && !s.hit && s.x > -30 && s.x < W + 30 && s.y > -30 && s.y < H + 30);
}
function hitsBox(e, x, y, r) {
  for (const bx of e.boxes) { const dx = e.x + bx[0] - x, dy = e.y + bx[1] - y, rr = bx[2] + r; if (dx * dx + dy * dy < rr * rr) return true; }
  return false;
}
// the enemy a shot strikes: the first box it touches, except that a live, hittable part (a head, a turret)
// wins over a shielded body it overlaps, so armour never swallows shots meant for the weak point in front of it
function shotTarget(x, y, r, blocked) {
  let first = null;
  for (const e of enemies) {
    if (e.dead || e.dying || e.y < -20 || !hitsBox(e, x, y, r)) continue;   // a dying boss lets shots through
    if (e.thru && blocked(e)) { vaultScratch(e, x, y); continue; }   // a vault: scratched, the shot flies on over it
    if (!blocked(e)) { if (!first || e.part) return e; }
    if (!first) first = e;
  }
  return first;
}
// v36: a shielded body whose own parts can still be hit lets shots fly on over it, so a part sitting inside the
// body's outline (the Warden's locks) can't be screened off by the hull around it
function passOver(e, blocked) { return blocked(e) && enemies.some(o => o.parent === e && !o.dead && !blocked(o)); }
// the Gull's spear runs through everything it can hurt, once each, along its whole length, and stops at a shield
function spearHits(s, blocked) {
  for (const e of enemies) {
    if (e.dead || e.dying || e.y < -20 || s.done.includes(e)) continue;
    if (!(hitsBox(e, s.x, s.y, 3) || hitsBox(e, s.x, s.y + 9, 3) || hitsBox(e, s.x, s.y + 18, 3))) continue;
    if (blocked(e)) { if (e.thru) { vaultScratch(e, s.x, s.y); continue; } if (!passOver(e, blocked)) { s.hit = true; sfx.ping(); parts.push({ x: s.x, y: s.y, vx: rand(-60, 60), vy: 60, life: 0.15, max: 0.15, size: 2, kind: 'spark', color: '#9fd8ff' }); return; } continue; }
    // Dec 3 (Pat): the spear is a focused shot, so it bites into armour twice as hard as anything else (half, not a quarter)
    const arm = e.armor; s.done.push(e); damage(e, (e.armor ? 0.5 : 1) * s.dmg, 1); hitKick(e, 0, -0.9, s.x, s.y); shotSplash(s, s.x, s.y, true); if (arm) goalSpearKill(e);
    parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.1, max: 0.1, size: 6, kind: 'muzzle', color: '#d8f4ff' });
  }
}
function hitEnemies() {
  const shotBlocked = (e) => e.invuln || e.needRelease;
  for (const s of shots) {
    if (s.pierce) { if (s.kind === 'scythe') scytheHits(s, shotBlocked); else spearHits(s, shotBlocked); continue; }
    const e = shotTarget(s.x, s.y, 2, shotBlocked);
    if (!e || passOver(e, shotBlocked)) continue;
    s.hit = true;
    if (shotBlocked(e)) { sfx.ping(); parts.push({ x: s.x, y: s.y, vx: rand(-60, 60), vy: 60, life: 0.15, max: 0.15, size: 2, kind: 'spark', color: '#9fd8ff' }); }
    else { damage(e, (e.armor ? 0.25 : 1) * (s.dmg || 1) * (s.kind === 'shear' ? shearFall(s) : 1), 1); hitKick(e, 0, -0.9, s.x, s.y); shotSplash(s, s.x, s.y, s.kind === 'lance' || s.dmg >= 1.5); if (s.kind === 'lock') goalLockKill(s, e); }
  }
  for (const s of shards) {
    const blocked = (e) => e.invuln || (e.needRelease && !(s.relN >= 1));
    const e = shotTarget(s.x, s.y, 3, blocked);
    if (!e || passOver(e, blocked)) continue;
    s.hit = true;
    if (blocked(e)) { sfx.ping(); spark(s.x, s.y, 3, '#9fd8ff', 80); }
    else { const v = Math.hypot(s.vx, s.vy) || 1; damage(e, 4, s.relMult); hitKick(e, s.vx / v * 2.2, s.vy / v * 2.2, s.x, s.y); spark(s.x, s.y, 4, '#ffd79a', 110); sfx.seedHit(s.x, s.relN, s.ripe); }
  }
  const p = player;
  if (p.alive && p.inv <= 0 && p.enter <= 0 && state === 'play') {
    for (const e of enemies) if (!e.dead && !e.noTouch && !e.ground && hitsBox(e, p.x, p.y, 2)) { playerHit(); break; }   // Dec 2: the ship flies over ground units
  }
}
function playerHit() {
  const p = player;
  if (!p.alive || p.inv > 0 || p.enter > 0 || state !== 'play' || victory || shipShielded() || TUNE.invincible) return;
  atkBroke(); p.alive = false; lives--; p.respawn = 1.6; if (stageStats) stageStats.lost++;
  // Dec 9: losing a ship no longer cools heat. Cooling on death was a life-throwing exploit (die to drop heat
  // by 0.3 and its score multiplier), so heat now only ever falls when a graft breaks, never when a ship is lost.
  if (chain > 0) { popup(p.x, p.y - 30, 'CHAIN LOST', '#ff8f8f'); say('Chain lost.', 3); }
  chain = 0; chainT = 0; relHeld = false; streak = 0; streakT = 0;
  clearShell(true); buzzReset();
  sfx.die(p.x); explode(p.x, p.y, 1.8, '#e6fff4'); impact('player');
  if (bioLook) { bioDeathClear(); if (typeof hvRip === 'function' && artOk('hv_ship0')) hvRip(p); }   // bio Stage 2: the death explosion wipes the screen under a white flash (11a8-bio-cancel.js)
  if (lives === 1) later(1.7, () => { if (state === 'play') { showToast('LAST SHIP', '#ff5d6c'); sfx.danger(); } });
}
function bumpStreak() {
  streak++; streakT = STREAK_TIME;
  if (streak > stats.bestStreak) stats.bestStreak = streak;
  if (streak % 10 === 0) { popup(player.x, player.y - 34, 'STREAK ' + streak, '#ff9cc8'); if (gate('streak', 200)) tone(880 + Math.min(streak, 60) * 12, 0.1, 'square', 0.04); }
}
function endStreak() {
  if (streak >= 8) { const b = Math.round(100 * streak * chainMult()); /* Dec 4: 20 -> 100 */ addScore(b); popup(player.x, player.y - 48, 'STREAK ' + streak + '  +' + paidPts(b), '#ffc4dc'); } // Dec 16: paid figure incl. heat
  streak = 0; streakT = 0;
}
function updateEnemyBullets(dt) {
  const p = player, live = p.alive && state === 'play', canDie = live && p.inv <= 0 && p.enter <= 0;
  // precompute graft positions for thorn collisions
  const gp = [];
  if (live) for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) { const g = rings[ri][si]; if (g && g.fly <= 0 && !spGone(ri, si)) { const [x, y] = slotPos(ri, si); gp.push(x, y, ri, si, Math.max(3.5, lpRow(lpIndex(ri, si))[6] * SHIP_S * 0.9)); } }
  let nearD = 99;
  const siphon = live && focusing && leechOn();   // LEECH Focus move (Pat Dec 15): pink seeds curve in
  let siphonLoad = 0;
  for (const b of eBullets) {
    if (b.mv) bulletMove(b, dt);
    if (siphon && !b.thorn && !b.scorch && !b.ghost && !b.vine && b.life > 0) {
      // a bend, not a snap: pull toward the heart, speed capped at the bullet's own; inside the graze
      // ring it is left alone (it is being grafted). Red is never pulled. Core contact stays lethal —
      // a careless siphon in a dense pattern can kill you; that risk is the move.
      const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
      if (d < TUNE.siphonR && d > GRAZE_R) {
        siphonLoad++;
        if (t - (b.sipT || -9) > 0.12) leechCatchSpark(b);
        if (b.sipSpd === undefined) b.sipSpd = Math.hypot(b.vx, b.vy) || 1;
        b.vx += dx / d * TUNE.siphonPull * dt; b.vy += dy / d * TUNE.siphonPull * dt;   // top of Claude range: the move should feel like a move
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > b.sipSpd) { b.vx *= b.sipSpd / sp; b.vy *= b.sipSpd / sp; }
        b.sipT = t; b.sipSd = b.x < p.x ? -1 : 1;
      }
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    // Dec 7 (Pat): a slow shot still drifting across the screen no longer vanishes when its 12 s run out; it keeps
    // going until it leaves (up to 40 s more). Held and caged shots (standing still) still time out as before
    if (b.life > 0 && (b.life -= dt) <= 0 && (b.ext || 0) < 20 && b.vx * b.vx + b.vy * b.vy > 16 && b.x > fieldL() - 10 && b.x < fieldR() + 10 && b.y > -10 && b.y < H + 10) { b.life += 2; b.ext = (b.ext || 0) + 1; }
    if (!live || b.life <= 0 || b.ghost) continue;
    const dx = b.x - p.x, dy = b.y - p.y, d2 = b.lance ? lanceDist2(b, p.x, p.y) : dx * dx + dy * dy;
    if (b.lance && b.y > H - 10 && !b.splintered) { b.splintered = true; spark(b.x, H - 6, 8, '#ffd0d4', 130); }
    if (d2 < 64 * 64) nearD = Math.min(nearD, Math.sqrt(d2));
    const hitR = b.r * 0.55 + 1.6;
    if (canDie && d2 < hitR * hitR) { b.life = 0; playerHit(); return; }
    // Dec 4 (Pat): Stage 3's white-hot scorch shots can't pass through armour: a plate they touch catches fire
    // Dec 4: a red thorn that hits one of the Spire's drones knocks it off (06c7-spire.js)
    if (b.thorn && live && spHit(b)) { b.life = 0; continue; }
    if ((b.thorn || b.scorch) && gp.length) {
      let broke = false;
      for (let i = 0; i < gp.length; i += 5) {
        const ex = gp[i] - b.x, ey = gp[i + 1] - b.y, rr = gp[i + 4] + b.r;
        const pd2 = b.lance ? lanceDist2(b, gp[i], gp[i + 1]) : ex * ex + ey * ey;
        if (pd2 < rr * rr && rings[gp[i + 2]][gp[i + 3]]) { if (mutMirror(gp[i + 2], gp[i + 3], b)) { b.life = 0; broke = true; break; } if (b.scorch) scorchPlate(gp[i + 2], gp[i + 3], b); else breakGraft(gp[i + 2], gp[i + 3]); b.life = 0; broke = true; break; }
      }
      if (broke) continue;
    }
    if (b.vine) { if (d2 < VINE_R * VINE_R && vineLatch(b)) b.life = 0; continue; }
    // Dec 12 (Pat: "Sometimes it feels like I dont absorb a bullet when im close to it"; "Keep the ring for now but try
    // the other fix. Dont want it to be easier. Just feel better"): a pink bullet in the ring used to graft only once it
    // left the ring again; now it grafts at its closest pass, the first frame it starts moving away from the heart
    // (by half a unit or more). Same ring, same bullets graft, the same pass has to be survived; it just pays out there.
    // Red darts, scorch shots and a full shell still settle when the bullet leaves, as before.
    let out = false;
    if (d2 < GRAZE_R * GRAZE_R) {
      if (b.grazed && !b.thorn && !b.scorch && Math.random() < dt * 9) grazeSpark(b, 1);   // Dec 12: a thin trickle while it stays close
      if (!b.grazed) { b.grazed = true; b.gd = d2; grazeFlash = 1; if (b.scorch) scorchBrush(b); else if (!b.thorn) { sfx.graze(b.x, grazeLadder()); grazeSpark(b, 3); } else { sfx.redGraze(b.x); spark(b.x, b.y, 1, '#8a4a52', 45); } }   // Dec 15: pink climbs the ladder, red entry is one flat tick + one dull spark
      else if (!b.thorn && !b.scorch && Math.sqrt(d2) > Math.sqrt(b.gd) + 0.5 && graftCount() < 36) {
        if (addGraft(b.x, b.y)) { b.grazed = false; grafted(b); continue; }
        b.gd = d2;   // no plate free to take it: it settles when it leaves, as before
      }
      else if (!b.thorn && !b.scorch && Math.sqrt(d2) > Math.sqrt(b.gd) + 0.5 && graftCount() >= 36 && leechOn()) {
        // full shell (#11): the closest pass that would have grafted triggers the frenzy instead, bullet drunk as a buzz
        b.grazed = false; leechFrenzy(b.x, b.y); buzzGraze(b); continue;
      }
      else b.gd = Math.min(b.gd, d2);
    }
    else if (b.grazed) out = true;
    if (out) {
      b.grazed = false;
      if (b.scorch) continue;
      if (b.thorn) { bumpStreak(); addScore(15 * chainMult() * streakMult()); spark(b.x, b.y, 2, '#ff9a9a', 50); }
      else if (addGraft(b.x, b.y)) grafted(b);
      else if (!b.scored && graftCount() >= 36) { b.scored = true; buzzGraze(b); }
      else if (!b.scored) { b.scored = true; bumpStreak(); addScore(10 * chainMult() * streakMult()); }
      hudScoreFlashT = t;   // Dec 10 (Pat): graze score tick — the score line pulses while grazing pays out
    }
  }
  leechLoad = siphon ? Math.min(0.16, siphonLoad * 0.04) : 0;
  p.nearD = nearD;
  eBullets = eBullets.filter(b => {
    const fl = fieldL(), fr = fieldR(), inb = b.x > fl - 20 && b.x < fr + 20 && b.y > -20 && b.y < H + 20;
    return b.life > 0 && inb;
  });
  if (eBullets.length > 900) eBullets.splice(0, eBullets.length - 900);
}
function grafted(b) { leechFrenzy(b.x, b.y); graftTwinkle(b); b.life = 0; bumpStreak(); stats.grafts++; addScore(40 * chainMult() * streakMult()); sfx.graft(graftCount(), b.x); impact('graft'); if (graftCount() === 36) fullGraftEvent(); bloomNote(); hudScoreFlashT = t; }
// Dec 3 (Pat): a soft twinkle where a grafted bullet was taken, in the bullet's own colour, as the ship reaches for it
const TWK_COL = { '': '#ffc4e2', cy: '#aef4ff', py: '#ffe4a0' };
// Dec 12 (graze sparks, Pat 7:30 PM "Allright next"): a pink bullet passing inside the graze ring scrapes a few mint
// sparks off your field where it crosses, flung along the bullet's path and outward, under the bullets.
function grazeSpark(b, n) {
  const p = player, a = Math.atan2(b.y - p.y, b.x - p.x), sp = Math.hypot(b.vx || 0, b.vy || 0) || 1;
  const ex = p.x + Math.cos(a) * GRAZE_R * 0.8, ey = p.y + Math.sin(a) * GRAZE_R * 0.8;
  for (let i = 0; i < n; i++) {
    const v = rand(50, 120), ox = Math.cos(a) * v * 0.6 + (b.vx || 0) / sp * v, oy = Math.sin(a) * v * 0.6 + (b.vy || 0) / sp * v;
    parts.push({ x: ex + rand(-2, 2), y: ey + rand(-2, 2), vx: ox, vy: oy, life: rand(0.12, 0.26), max: 0.26, size: rand(1.2, 2.2), kind: 'spark', color: i % 3 === 2 ? '#f4fff8' : '#b8ffcf' });
  }
}
function graftTwinkle(b) { parts.push({ kind: 'twk', x: b.x, y: b.y, vx: 0, vy: 0, life: 0.36, max: 0.36, size: 1, color: TWK_COL[b.tint || ''] || '#fff0f6', rot: Math.random() * 0.6 - 0.3 }); }
function updateParts(dt) {
  const add = []; bioShardTick -= dt; if (HV_RAGS.length) hvRagsUpdate(dt);
  for (const q of parts) {
    if (q.wait > 0) { q.wait -= dt; continue; }
    q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.kind === 'smoke') { q.vx *= 0.97; q.vy = q.vy * 0.97 + 1.2; q.x += Math.sin(q.life * 3 + q.size) * 6 * dt; }
    else if (q.kind === 'fire') { q.vx *= 0.9; q.vy = q.vy * 0.9 + 0.6; }
    else if (q.kind === 'debris') {
      q.vx *= 0.975; q.vy *= 0.975;
      if (q.burn && q.life > q.max * 0.3 && Math.random() < 0.3) add.push({ x: q.x, y: q.y, vx: rand(-8, 8), vy: rand(8, 20), life: rand(0.25, 0.45), max: 0.45, size: q.size * rand(0.7, 1.2), kind: 'smoke' });
    }
    else if (q.kind === 'plate') {
      q.vx *= 0.965; q.vy = q.vy * 0.965 + 1.5; q.rot += q.vr * dt; q.vr *= 0.985;
      if (q.burn && q.life > q.max * 0.5 && Math.random() < 0.25) add.push({ x: q.x, y: q.y, vx: rand(-8, 8), vy: rand(8, 20), life: rand(0.25, 0.4), max: 0.4, size: 2.5 * q.size, kind: 'smoke' });
    }
    else if (q.kind === 'goldbit') bioShardUpdate(q, dt);
    else if (q.kind === 'sip') { const f = Math.min(1, dt * 22); q.x += (player.x - q.x) * f; q.y += (player.y - 4 - q.y) * f; }
    else if (q.kind === 'leechmote') { const u = 1 - q.life / q.max, e = u * u * (3 - 2 * u); q.x = q.sx + (player.x + q.sd * 9 - q.sx) * e + Math.sin(u * Math.PI) * 10 * q.sd; q.y = q.sy + (player.y - 46 - q.sy) * e - Math.sin(u * Math.PI) * 6; }
    else if (q.kind === 'wave') { if (q.clear && q.life > 0) haloSweep(player.x, player.y, q.size * (1.05 - 0.4 * q.life / q.max) + 4); }   // Dec 10 (Pat): the release wave starts at 0.65 of its size, not 0.45 — matches the instant halo and the drawn ring
    else if (q.kind !== 'text') { q.vx *= 0.95; q.vy *= 0.95; }
  }
  parts = parts.filter(q => q.life > 0);
  if (add.length && parts.length < 1200) for (const q of add) parts.push(q);
}


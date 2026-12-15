// ---------- v39 (preview): staged boss deaths ----------
// A boss no longer pops the instant its health runs out. It comes apart in three stages over DEATH_LEN seconds,
// then the usual death (its own onDeath: the big blast, the victory or the banner) plays out:
//  1. Breaking (0 to DEATH_A): it stops fighting, its bullets turn to points, its loose parts tear off one by one
//     and fall away burning, and fires start to vent from its hull.
//  2. Breaching (DEATH_A to DEATH_B): blasts march across its body, armour sprays off in waves, it shudders and
//     starts to sink and tilt, venting more fire and smoke.
//  3. Critical (DEATH_B to DEATH_LEN): it flashes white faster and faster, sparks are drawn into its core, then
//     a white bloom and a shockwave, and it is gone.
// The Tesseract keeps its own death for now (Pat: "Skip the tesseract until I play it some more").
const DEATH_A = 1.0, DEATH_B = 2.2, DEATH_LEN = 2.9;
const deathRings = [];
// Dec 1 (Pat's list): slow-motion boss deaths. Time drops to a crawl as a boss breaks and again as it blooms,
// with dark bars closing in top and bottom, then eases back. Dec 14 (Pat): end/final boss only; mid-boss none.
let slowT = 0, slowLen = 0, slowLo = 1;
const endBossOf = (e) => e.guardian || ['warship', 'matriarch', 'helio', 'firstgraft', 'root'].includes(e.type);
function slowMo(len, lo) { if (RM) lo = Math.max(lo, 0.55); if (slowT > 0 && slowLo <= lo) return; slowT = slowLen = len; slowLo = lo; }
function slowK() {
  if (slowT <= 0) return 1;
  const u = 1 - slowT / slowLen;
  return u < 0.12 ? 1 + (slowLo - 1) * (u / 0.12) : u < 0.68 ? slowLo : slowLo + (1 - slowLo) * ((u - 0.68) / 0.32);
}
// the loop steps the game through this: a real step in, a slowed game step out
function slowStep(step) { const k = slowK(); if (slowT > 0 && !frozen() && !(hitStop > 0)) slowT -= step; return step * k; }   // the slow holds through a pause or a hit stop
function slowClear() { slowT = 0; }
function drawSlowMo() {
  const k = slowK(); if (k >= 1) return;
  const s = (1 - k) / Math.max(0.01, 1 - slowLo), h = Math.round(30 * s);
  ctx.fillStyle = 'rgba(0,0,0,' + (0.8 * s).toFixed(2) + ')';
  ctx.fillRect(-20 - PAN, -20, W + 40 + 2 * PAN, h + 20); ctx.fillRect(-20 - PAN, H - h, W + 40 + 2 * PAN, h + 20);
}
function bossDeathStart(e) {
  if (!e.boss || e.deathDone || e.dying || e.type === 'tesseract' || e.noStagedDeath) return false;
  e.dying = { t: 0, bx: e.x, by: e.y, tilt: (e.deathTilt || (Math.random() < 0.5 ? -1 : 1)) * 0.22,   // e.deathTilt: -1 left, 1 right (Dec 8: the chase Dreadnought only tips left)
    nextFire: 0, nextBlast: DEATH_A, nextFlash: DEATH_B, kids: enemies.filter(o => o !== e && !o.dead && (o.parent === e || (o.part && !o.boss))) };
  e.hp = 0.001; e.invuln = true; e.noTouch = true; e.rage = false;
  e.dyingUpdate = e.update; e.update = bossDying;
  cancelBullets();
  flash = Math.max(flash, e.type === 'helio' ? 0.12 : 0.35); if (!e.elite) shake = Math.max(shake, 0.6); hitStop = Math.max(hitStop || 0, 0.12);   // Dec 14: e.elite, a bio wave heavy that dies like a boss (no shake: Pat, shake only for mid/end bosses; hitStop restored Dec 15, it was stuck inside this comment)
  if (!bossSnd(e, 'Break', 0.95)) sfx.boom(true, e.x); impact('big');   // v40: its own break-apart sound
  if (endBossOf(e)) slowMo(1.0, 0.45);   // Dec 2 (Pat): a touch less slow, so it reads as slow motion, not lag
  // the parts go first, one after another
  const K = e.dying.kids;
  K.forEach((o, i) => later(0.12 + i * Math.min(0.2, 0.75 / K.length), () => { if (o.dead) return; o.dead = true; explode(o.x, o.y, 1.3); shatter(o); wreckFall(o.x, o.y, 1); sfx.boom(false, o.x); }));
  return true;
}
// a random point on the boss's body (one of its hit boxes)
function deathPoint(e, k) {
  const L = e.deathBoxes || e.boxes;   // deathBoxes: the battleship's blasts cover its hull, not just the eye it is hit on
  const B = L && L.length ? L[(Math.random() * L.length) | 0] : [0, 0, 30];
  const a = rand(0, TAU), r = Math.sqrt(Math.random()) * B[2] * (k || 0.8);
  return [e.x + B[0] + Math.cos(a) * r, e.y + B[1] + Math.sin(a) * r];
}
// a burning chunk that drops away trailing smoke
function wreckFall(x, y, k) {
  for (let i = 0; i < 3 * k; i++) {
    const life = rand(0.9, 1.5);
    parts.push({ kind: 'plate', key: 'st_plate' + ((Math.random() * 5) | 0), x, y, vx: rand(-70, 70), vy: rand(-40, 30), rot: rand(0, TAU), vr: rand(-6, 6), size: rand(1.0, 1.6) * k, life, max: life, burn: true });
  }
}
function bossDying(e, dt) {
  const d = e.dying; d.t += dt;
  const LEN = e.deathLen || DEATH_LEN, A = DEATH_A * LEN / DEATH_LEN, B = DEATH_B * LEN / DEATH_LEN;
  const T = d.t, u = clamp((T - A) / (LEN - A), 0, 1);
  // shudder, sink and tilt, harder as it goes
  const sh = 1.5 + 6 * u;
  e.x = d.bx + rand(-sh, sh); e.y = d.by + 26 * u * u + rand(-sh, sh) * 0.6;
  e.dieTilt = d.tilt * u * u;
  if (e.dyingFx) e.dyingFx(e, dt);   // Dec 13: a boss's own death choreography on top (the bio Ossuary only)
  // fires and smoke venting from the hull
  d.nextFire -= dt;
  if (d.nextFire <= 0) {
    d.nextFire = 0.09 - 0.06 * u;
    const [x, y] = deathPoint(e);
    parts.push({ x, y, vx: rand(-30, 30), vy: rand(-60, -10), life: 0.5, max: 0.5, size: rand(5, 9), kind: 'fire' });
    parts.push({ x, y, vx: rand(-15, 15), vy: rand(-30, -5), life: 1.1, max: 1.1, size: rand(8, 14), kind: 'smoke' });
  }
  // the breaches: blasts across the body, armour spraying off
  if (T >= A && T < B && T >= d.nextBlast) {
    d.nextBlast = T + rand(0.1, 0.17);
    const [x, y] = deathPoint(e, 0.9);
    explode(x, y, rand(1.3, 2.1)); spark(x, y, 8, '#ffd79a', 180);
    if (Math.random() < 0.4) { shatter(e); wreckFall(x, y, 1.2); }
    if (!e.elite) shake = Math.max(shake, 0.35); flash = Math.max(flash, 0.06);
    if (gate('deathBlast', 90)) sfx.boom(Math.random() < 0.35, x);
  }
  // critical: white pulses, faster and faster, sparks drawn into the core
  if (T >= B) {
    if (!d.crit) { d.crit = true; d.critSnd = bossSnd(e, 'Crit', 0.75); }
    if (T >= d.nextFlash) { const v = (T - B) / (LEN - B); d.nextFlash = T + 0.16 * (1 - v) + 0.035; e.flashT = 0.05; if (!d.critSnd && gate('deathTick', 40)) tone(500 + 900 * v, 0.05, 'square', 0.05); }
    for (let i = 0; i < 3; i++) { const a = rand(0, TAU), r = rand(70, 140); parts.push({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 3.2, vy: -Math.sin(a) * r * 3.2, life: 0.3, max: 0.3, size: 2, kind: 'spark', color: '#ffe6f2' }); }
  }
  if (T >= LEN) {
    // the bloom: a white flash, a shockwave ring, then the boss's own death
    flash = Math.max(flash, e.type === 'helio' ? 0.25 : 0.9); if (!e.elite) shake = Math.max(shake, 1); hitStop = Math.max(hitStop || 0, 0.15);   // the Heliostat's sun is its own light: a short pop, not a wash
    deathRings.push({ x: e.x, y: e.y, t0: t });
    if (endBossOf(e)) slowMo(1.5, 0.38);   // Dec 14 (Pat): slomo only on final/end boss death, not mid-boss or elite
    spark(e.x, e.y, 40, '#ffffff', 320); spark(e.x, e.y, 30, '#ff9ac0', 240);
    if ((BANK.sx_guardian_death || []).length) sfx.bossDeath(e.x);   // Dec 3: Pat's guardian death lands on the bloom
    explode(e.x, e.y, 3.2);
    e.update = e.dyingUpdate; e.invuln = false; e.deathDone = true; e.dieTilt = 0;
    kill(e, 1);
  }
}
// the shockwave of the bloom: a hot white ring and a pink one behind it, racing out across the screen
function drawBossDeath() {
  for (let i = deathRings.length - 1; i >= 0; i--) {
    const R = deathRings[i], age = t - R.t0; if (age > 0.7 || age < 0) { deathRings.splice(i, 1); continue; }
    const k = age / 0.7, r = 20 + 300 * (1 - (1 - k) ** 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 * (1 - k); ctx.strokeStyle = '#ff9ac0'; ctx.lineWidth = 10 * (1 - k) + 2; ctx.beginPath(); ctx.arc(R.x, R.y, r * 0.86, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.9 * (1 - k); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); ctx.arc(R.x, R.y, r, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

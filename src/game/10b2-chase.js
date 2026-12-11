// ---------- the Hollow Dreadnought chase (Dec 8, Pat: "number 2 for the dreadnought concept. Lets go big!") ----------
// The warship is 2.6 screens long (Pat's Gemini sections, tools/art/fx/dn_chase.py) and you chase it down its length.
//  entrance: WARNING, its shadow slides up under you, then the whole ship roars up over your head and out of the top.
//    You catch it up: it sinks back in from the top under you, engines first, and holds.
//  act 1, the engines: four nacelles breathe short plumes down the screen (lanes open and shut), no shots (Dec 8 Pat);
//    four flak turrets and the citadel guns cover them. A dead engine goes dark. Break the engines and turrets.
//  act 2, the gun decks: the ship slides on down; flak turrets, missile pits, the deck vents and red thorn rings. The
//    armoured hatch only cracks under a release and hides a graft core.
//  act 3, the bow: the ship slows to its nose. The bow guns cover the cockpit; shoot the cockpit off and the bridge
//    tears open on the grafted eye:
//    a turning crown of red thorns laced with seeds, and corkscrews. It dies in white and breaks up from the nose back.
// Every part is its own enemy with the clean art crop of its box; the hull under it already shows every part broken
// (st_dnc_base), and a finished act's section swaps to the damaged art (st_dnc_dmg). Positions are hull art px
// (1 art px = 1 game unit) from the hull's top-left. The anchor e.x, e.y is the bridge eye, so the staged death and
// the boss's hit box sit there; the hull is drawn from it.
// Rough first cut for Pat to feel in motion: numbers and patterns are first guesses.
const DNC_EYE = [271, 290];                 // the grafted eye in the torn bridge, hull art px
const DNC_HOLD = [0, -1120, -560, -40];     // hull top's screen y while each act holds
const DNC_BAND = [0, [1150, DNC_H], [560, 1150], [0, 560]];   // each act's section of the hull, art rows
const DNC_HP = { nacelle: 70, turret: 42, small: 16, citadel: 80, windows: 50, pit: 30, hatch: 40, wing: 30, bridge: 150 };
const DNC_GUN = { turret: 1, small: 1, citadel: 1, windows: 1, pit: 1 };
const DNC_KEY = { nacelle: 1, turret: 1, windows: 1, pit: 1 };   // what has to break to finish an act
// Dec 8 Pat: in act 3 the cockpit itself is the target and blows off on its own damage, not once the bow guns are gone
const dncKey = (kind, act) => act === 3 ? kind === 'bridge' : !!DNC_KEY[kind];
const DNC_PTS = { nacelle: 4000, turret: 3000, small: 1000, citadel: 5000, windows: 3000, pit: 2000, hatch: 6000, wing: 1500, bridge: 8000 };
const dncTop = (e) => [e.x - DNC_EYE[0], e.y - DNC_EYE[1]];          // the hull's top-left on screen
const dncAt = (e, ax, ay) => { const [x, y] = dncTop(e); return [x + ax, y + ay]; };
function startBoss() {
  holdTimeline = true;
  showNamePlate('HOLLOW DREADNOUGHT', 'GUARDIAN', 'SOMETHING HUGE IS COMING UP BEHIND YOU', '#ff6b7e', 3); sfx.alarm();
  const sy0 = H + 60;
  const e = spawn({ type: 'warship', name: 'HOLLOW DREADNOUGHT', x: 180, y: sy0 + DNC_EYE[1], hp: 0, maxhp: 0, boss: true, big: true, invuln: true, noTouch: true, noSteal: true, score: 30000, deathTilt: -1,   // no harpoon claw while the hull scrolls past: it comes with the eye (dncEyeOpen)
   
    phase: 'enter', sub: 'shadow', et: 0, sy: sy0, act: 0, stage: 0, stages: 3, childMax: 0, scorch: [], smokeT: 0, gunT: 2, crT: 2, mvT: 9, mv: 0, boxes: [],
    update: dncUpdate, rageFire: dncCrown, rageFirst: 0.4,
    onDeath(e) {
      for (const o of enemies) if (o.parent === e && !o.dead) { o.dead = true; explode(o.x, o.y, 1.2); }
      bigBlast(e.x, e.y, 90, 18); cancelBullets(); bossRef = null;
      dncBreakUp(e);
      startVictory(e);
    },
    draw: dncDraw, drawAbove: dncDrawOver });
  underAll(e);
  bossRef = e; e.song = 'bwarden';
}
// Dec 9 Pat: "during each segment just have it shift around a bit", so it reads as flying, not a scrolling floor.
// Two slow waves on each axis (never repeating exactly), eased in once the fight starts and out when it dies;
// rounded to whole art pixels so the hull and the parts drawn over it move together.
function dncDrift(e, dt) {
  e.dw = (e.dw || 0) + ((e.phase === 'fight' && !e.dying ? 1 : 0) - (e.dw || 0)) * Math.min(1, dt * 0.6);
  const t = e.t, w = e.dw;
  e.dx = Math.round(w * (13 * Math.sin(t * 0.37) + 5 * Math.sin(t * 0.91 + 1.3)));
  e.dy = Math.round(w * (8 * Math.sin(t * 0.29 + 0.6) + 3 * Math.sin(t * 0.73 + 2.1)));
}
function dncSetY(e) { e.y = e.sy + DNC_EYE[1] + (e.dy || 0); e.x = 180 + (e.dx || 0); }
function dncUpdate(e, dt) {
  e.t += dt;
  if (e.phase === 'enter') return dncEnter(e, dt);
  // the scroll: ease toward this act's hold (slow: Pat wants the size kept and the scroll slowed)
  const goal = DNC_HOLD[Math.min(3, e.act)], d = goal - e.sy;
  e.sy += Math.sign(d) * Math.min(Math.abs(d), Math.max(14, Math.min(85, Math.abs(d) * 0.9)) * dt);
  e.holding = Math.abs(d) < 2;
  dncDrift(e, dt);
  dncSetY(e);
  dncSmoke(e, dt);
  if (e.act === 1) dncPlumeHit(e);
  // Dec 8 Pat: guns really go offline, so the deck's thorn rings come from the vents and stop when both are gone
  if (e.act === 2 && e.holding && enemies.some(p => p.parent === e && !p.dead && p.kind === 'windows')) {
    // red thorn rings out of the deck between the gun rows: they brake, hang and dart at you
    e.crT -= dt;
    if (e.crT <= 0) {
      e.crT = 3.6; const [x, y] = dncAt(e, 271, 900), n = 12, off = aim(x, y) + Math.PI / n;
      for (let i = 0; i < n; i++) eshotX(x, y, off + i * TAU / n, 150, { acc: -250, minS: 0, stop: 1.3, goS: 185 }, true);
    }
  }
  if (e.act === 4) dncEye(e, dt);
}
// the entrance: the shadow, then the ship roars up over you and away out of the top; then it sinks back in under you
function dncEnter(e, dt) {
  e.et += dt;
  if (e.sub === 'shadow') {
    e.shy = H + 80 - e.et * 520;
    if (e.et >= 2.1) { e.sub = 'fly'; e.ft = 0; e.sy = H + 40; sfx.flyover && sfx.flyover(); rumble(0.6, 0.8, 1800); }
  } else if (e.sub === 'fly') {
    e.ft += dt; e.sy -= (620 + e.ft * 420) * dt;
    shake = Math.max(shake, 0.22);
    if (e.sy < -DNC_H - 40) { e.sub = 'catch'; e.ft = 0; e.sy = -DNC_H - 20; }
  } else {
    // catching it up: it slides back down in from the top, engines first, under you now
    e.ft += dt; const u = clamp(e.ft / 4.5, 0, 1), k = 1 - Math.pow(1 - u, 3);
    e.sy = -DNC_H - 20 + (DNC_HOLD[1] + DNC_H + 20) * k;
    if (u >= 1) {
      e.phase = 'fight'; e.sub = null; e.t = 0;
      bossIntro(e, 'STAGE 1 GUARDIAN', 'A warship that the lattice ate', '#ff6b7e');
      dncAct(e, 1);
    }
  }
  dncSetY(e);
}
// an act opens: its parts wake
function dncAct(e, a) {
  e.act = a; e.stage = Math.min(3, a); e.holding = false; e.ending = false;
  let sum = 0;
  for (const k in DNC_PARTS) {
    const [kind, act, x0, y0, x1, y1] = DNC_PARTS[k];
    if (act !== a) continue;
    const hp = DNC_HP[kind]; sum += hp;
    const w = x1 - x0, h = y1 - y0, r = Math.min(w, h) / 2, n = Math.max(1, Math.round(Math.max(w, h) / Math.min(w, h)));
    const boxes = [];
    for (let i = 0; i < n; i++) { const f = n === 1 ? 0 : (i / (n - 1) - 0.5); boxes.push(w >= h ? [f * (w - 2 * r), 0, r * 0.9] : [0, f * (h - 2 * r), r * 0.9]); }
    const o = spawn({ type: 'dnc_part', part: true, parent: e, k, kind, act, ax: (x0 + x1) / 2, ay: (y0 + y1) / 2, w, h, hp, score: DNC_PTS[kind] || 1000,
      noTouch: true, noShake: true, big: kind !== 'small', fireT: 1.6 + Math.random() * 1.8, plT: Math.random() * 3,
      needRelease: kind === 'hatch', thru: kind === 'hatch', key: dncKey(kind, act),
      update: dncPartUpdate, onDeath: dncPartGone, draw: dncPartDraw });
    o.box0 = kind === 'bridge' ? [[DNC_EYE[0] - o.ax, DNC_EYE[1] - o.ay - 12, 64]] : boxes; o.boxes = []; dncPartPlace(o);   // the cockpit: one round target over the canopy, not its whole box
  }
  e.childMax = sum;
  e.guns0 = enemies.filter(p => p.parent === e && !p.dead && p.act === a && DNC_GUN[p.kind]).length;
  if (a > 1) showBanner('PHASE ' + a, a === 2 ? 'THE GUN DECKS' : 'THE BOW', '#ffb347', 2.2);
}
function dncPartPlace(o) { const [x, y] = dncAt(o.parent, o.ax, o.ay); o.x = x; o.y = y; }
function dncPartUpdate(o, dt) {
  const e = o.parent; o.t += dt;
  dncPartPlace(o);
  // a part only fights once its act holds and it is on screen
  const live = e.holding && o.y > 70 && o.y < H - 40;
  o.invuln = !live || !!e.dying; o.boxes = live ? o.box0 : [];   // out of play it takes no shots and stops none
  if (o.kind === 'nacelle') o.plT += dt;
  if (o.kind === 'turret') { dncHeadAim(o, dt); if (o.sw && (!live || e.dying || cine)) o.sw = null; else if (o.sw) dncSweep(o, dt); }
  if (!live || e.dying || cine) return;
  o.fireT -= dt;
  if (o.fireT > 0) return;
  const x = o.x, y = o.y, A = e.act;
  const f0 = o.fireT;
  switch (o.kind) {
    // Dec 8 Pat: no bullet spray from the engines; the plumes are their challenge
    case 'turret': {    // Dec 8 4:11 PM Pat: "cook up a more complex bullet pattern": a sweep, see dncSweep
      o.fireT = A === 3 ? 2.1 : 2.6; dncSweepStart(o); break; }
    case 'small': o.fireT = 1.5; eshot(x, y, aim(x, y), 140); break;
    case 'citadel': o.fireT = 3; o.n = (o.n || 0) + 1; starRing(x, y, 5, 6, 90, aim(x, y) + Math.PI / 5 + o.n * 0.3, 0.5, { av: o.n % 2 ? 0.45 : -0.45, avT: 1.6 }); break;
    case 'windows': o.fireT = 3.2; o.n = (o.n || 0) + 1; lattice(x, y, 14, 86, o.n * 0.37, 0.5); break;
    case 'pit': o.fireT = 3.6; wsMissile(x, y, o.ax < DNC_W / 2 ? -1 : 1); break;
    default: o.fireT = 99;
  }
  // Dec 8 Pat: as guns go offline the ones still standing fire faster (down to 0.65x the wait with one gun left)
  if (o.fireT < 99) { const up = enemies.filter(p => p.parent === e && !p.dead && p.act === A && DNC_GUN[p.kind]).length, n = e.guns0 || 1;
    o.fireT = f0 + (o.fireT - f0) * (0.65 + 0.35 * (n > 1 ? clamp((up - 1) / (n - 1), 0, 1) : 1)); }
}
// the exhaust: each live nacelle's plume burns 1.3 s in every 3.2, the four out of step, so lanes open and shut
const DNC_PLUME = 70;
function dncPlume(o) {
  const ph = (o.plT + (o.ax < DNC_W / 2 ? 0 : 1.6) + (o.w > 83 ? 0.8 : 0)) % 3.2;
  const u = ph / 1.3, sw = u < 0.15 ? u / 0.15 : u > 0.85 ? (1 - u) / 0.15 : 1;
  return { on: ph < 1.3, warn: ph > 2.75, u, len: Math.round(DNC_PLUME * (0.6 + 0.4 * sw)) };   // len: drawn and hurts the same
}
function dncPlumeHit(e) {
  if (!e.holding) return;
  for (const o of enemies) {
    if (o.parent !== e || o.dead || o.kind !== 'nacelle') continue;
    const p = dncPlume(o); if (!p.on) continue;
    const y0 = o.y + o.h / 2 - 4, hw = o.w * 0.2;
    if (Math.abs(player.x - o.x) < hw && player.y > y0 && player.y < y0 + p.len) playerHit();
  }
}
function dncPartGone(o) {
  const e = o.parent;
  e.scorch.push([o.ax, o.ay]);
  // Dec 8 Pat: small guns and wings break with no shake, the rest with a soft one
  partBlast(o.x, o.y, Math.min(24, o.w / 3), o.kind === 'small' ? 2 : 4, o.kind === 'small' || o.kind === 'wing' ? 0 : 0.3);
  if (o.kind === 'hatch') dropCore(o.x, o.y);
  // a nacelle takes its wing with it
  if (o.kind === 'nacelle' && o.w <= 83) for (const w of enemies) if (w.parent === e && !w.dead && w.kind === 'wing' && (w.ax < DNC_W / 2) === (o.ax < DNC_W / 2)) later(0.3, () => { if (!w.dead) kill(w); });
  if (o.act !== e.act || e.ending || enemies.some(p => p.parent === e && !p.dead && p.key)) return;
  e.ending = true;
  // the act is over: what's left blows, the bullets go under a full white, the section scorches, the ship slides on
  for (const p of enemies) if (p.parent === e && !p.dead && p !== o) later(0.15 + Math.random() * 0.5, () => { if (!p.dead) kill(p); });
  dncActPayoff(e, e.act);
  flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); shake = Math.max(shake, 0.6); sfx.boom(true, o.x);
  later(0.7, () => {
    if (e.dead || e.dying) return;
    e.done = Math.max(e.done || 0, e.act);
    if (e.act < 3) dncAct(e, e.act + 1);
    else dncEyeOpen(e);
  });
}
// the cockpit is shot off: the bridge tears open on the eye
function dncEyeOpen(e) {
  e.act = 4; e.stage = 3; e.done = 3; e.invuln = false; e.childMax = 0; e.hp = e.maxhp = 800;
  e.boxes = [[0, 0, 30]];
  e.noSteal = false; stealT = 4;   // Dec 8 (Pat said yes to my list): now the eye holds still, it fires its harpoon claw at your plates
  cancelBullets(); shake = Math.max(shake, 0.5); sfx.boom(true, e.x);
  for (let i = 0; i < 14; i++) { const a = rand(0, TAU), v = rand(60, 170); parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, max: 0.6, size: 2, kind: 'spark', color: i % 2 ? '#a8e4ff' : '#ffffff' }); }
  explode(e.x, e.y, 1.8); wreckFall(e.x, e.y, 1.4);
  showBanner('PHASE 3', 'THE EYE IS OPEN', '#ff6b7e', 2);
}
// the crown: a ring of red thorns turning out of the eye with seeds laced between them, the turn flipping each time
function dncCrown(e) {
  e.crN = (e.crN || 0) + 1; const n = 14, rot = e.crN * 0.23, av = e.crN % 2 ? 0.5 : -0.5;
  for (let i = 0; i < n; i++) {
    eshotX(e.x, e.y, rot + i * TAU / n, 78, { av, avT: 2.2 }, true);
    eshotX(e.x, e.y, rot + (i + 0.5) * TAU / n, 96, { av, avT: 2.2, tint: '' });
  }
  sfx.thorn && sfx.thorn();
}
function dncEye(e, dt) {
  // two movements in turn: the crown with aimed flak from the bow, then the corkscrew
  e.mvT -= dt;
  if (e.mvT <= 0) { e.mv ^= 1; e.mvT = e.mv ? 7 : 9; e.kS = 1.2; e.crT = 0.5; }
  if (!e.mv) {
    e.crT -= dt; if (e.crT <= 0) { e.crT = 2.3; dncCrown(e); }
    e.gunT -= dt; if (e.gunT <= 0) { e.gunT = 1.1; for (const sx of [-1, 1]) { const [x, y] = dncAt(e, 271 + sx * 140, 470), g = aim(x, y); wsShell(x, y, g, 200); } }
  } else wsCorkscrew(e, e.x, e.y, dt);
}
// smoke and fire from every broken part on screen
function dncSmoke(e, dt) {
  e.smokeT -= dt;
  if (e.smokeT > 0 || !e.scorch.length || parts.length > 900) return;
  e.smokeT = 0.15;
  const [ax, ay] = e.scorch[(Math.random() * e.scorch.length) | 0], [x, y] = dncAt(e, ax + rand(-8, 8), ay + rand(-8, 8));
  if (y < -30 || y > H + 30) return;
  // Dec 11 (Pat: "Wire it in"): the Gemini black smoke, six frames from ember to thin wisp, stepped over the puff's life
  const L = rand(1.1, 1.4);
  parts.push({ x: Math.round(x), y: Math.round(y), vx: rand(-6, 6), vy: rand(30, 55), life: L, max: L, kind: 'xp', key: 'st_bsmk_', n: 6 });
  if (Math.random() < 0.4) parts.push({ x, y, vx: rand(-10, 10), vy: rand(-20, 10), life: 0.4, max: 0.4, size: rand(3, 6), kind: 'fire' });
}
// ---------- drawing ----------
function dncBand(k, cx, cy, y0, r0, r1, x0, x1) {
  if (y0 + r1 < 0 || y0 + r0 > H) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x0 === undefined ? -40 : cx - DNC_W / 2 + x0, y0 + r0, x0 === undefined ? W + 80 : x1 - x0, r1 - r0); ctx.clip();
  spr(k, cx, cy, 1); ctx.restore();
}
function dncHull(e, top, sc) {
  const [x0, y0] = top, k = e.phase === 'enter' ? 'st_dnc_clean' : 'st_dnc_base';
  if (!artOk(k)) return;
  const cx = x0 + DNC_W / 2 * sc, cy = y0 + DNC_H / 2 * sc;
  if (sc === 1) spr(k, cx, cy, 1);
  else { const S = SPR[k]; ctx.imageSmoothingEnabled = false; ctx.drawImage(S.im, x0, y0, DNC_W * sc, DNC_H * sc); }
  if (sc !== 1 || k !== 'st_dnc_base' || !artOk('st_dnc_clean')) return;
  // the acts you haven't reached yet are still whole, and so is the bridge until the eye tears out
  const a = Math.min(3, e.act);
  if (a < 3) dncBand('st_dnc_clean', cx, cy, y0, 0, DNC_BAND[a][0]);
  if (e.act < 4) { const b = DNC_PARTS.bridge; dncBand('st_dnc_clean', cx, cy, y0, b[3], b[5], b[2], b[4]); }
  // the finished acts' sections show the damaged hull
  if (sc === 1 && e.done && artOk('st_dnc_dmg')) for (let a = 1; a <= e.done; a++) {
    const [r0, r1] = DNC_BAND[a]; dncBand('st_dnc_dmg', cx, cy, y0, r0, r1);
  }
}
function dncDraw(e) {
  if (e.phase === 'enter') {
    // the shadow far below, bigger than the ship and soft
    if (e.sub === 'shadow' && artOk('st_dnc_clean')) {
      const S = SPR.st_dnc_clean, sh = S.shadow || (S.shadow = tintOf(S.im, '#05070c'));
      if (sh) { ctx.save(); ctx.globalAlpha = 0.4; ctx.drawImage(sh, 180 - DNC_W * 0.7, e.shy, DNC_W * 1.4, DNC_H * 1.4); ctx.restore(); }
    }
    if (e.sub !== 'catch') return true;
  }
  dncHull(e, dncTop(e), 1);
  if (e.act === 4 || e.dying) dncEyeDraw(e);
  if (e.act === 4 || e.dying) heartGlow(e.x, e.y, 22, 0.5 + 0.3 * Math.sin(t * 9));
  return true;
}
// Dec 8 Pat: the torn-out eye tracks you like the Stage 5 eye: the iris eases toward the ship and tucks under the lids
function dncEyeDraw(e) {
  if (!artOk('st_dnc_eye_iris')) return;
  const [x, y] = dncAt(e, DNC_EYE_LAYERS[0], DNC_EYE_LAYERS[1]);
  const dx = player.x - x, dy = player.y - y, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 160);
  const wx = player.alive ? dx / d * 8 * f : 0, wy = player.alive ? dy / d * 3 * f : 0, k = 0.08;   // eased once a drawn frame, like ne_iris
  e.eyX = (e.eyX || 0) + (wx - (e.eyX || 0)) * k; e.eyY = (e.eyY || 0) + (wy - (e.eyY || 0)) * k;
  spr('st_dnc_eye_iris', x + Math.round(e.eyX), y + Math.round(e.eyY), 1);
  spr('st_dnc_eye_glint', x, y, 1);
  spr('st_dnc_eye_lids', x, y, 1);
}
// flying over your head: drawn above you, a little bigger (nearer)
function dncDrawOver(e) {
  if (e.phase === 'enter' && e.sub === 'fly') { const sc = 1.12; dncHull(e, [180 - DNC_W / 2 * sc, e.sy], sc); }
}
function dncPartDraw(o) {
  const k = 'st_dnc_p_' + o.k;
  if (o.kind === 'nacelle') dncPlumeDraw(o);
  if (artOk(k)) spr(k, o.x, o.y, 1);
  if (o.kind === 'turret') dncHeadDraw(o);
  return true;
}
// Dec 8 Pat: the big turrets swing toward you and kick back on a shot. 4:11 PM on v172: they swung so far out they fired
// off screen. Each head turns across the deck (frames DNC_TURN.lo[side] .. +(n-1)*step degrees off its rest line), and it
// only ever fires into a downward cone, so every shell crosses the play area.
const DNC_CONE = [Math.PI / 4, Math.PI * 3 / 4];
function dncHeadAt(o) { const p = DNC_PIVOT[o.k] || [0, 0]; return [o.x + p[0], o.y + p[1]]; }
function dncHeadRest(o) { return o.ax < DNC_W / 2 ? Math.PI : 0; }
function dncHeadLo(o) { return DNC_TURN.lo[o.k.includes('_r') ? 'r' : 'l']; }
// screen angle -> the head's turn off its rest line, kept inside its frames
function dncHeadRot(o, a) {
  const lo = dncHeadLo(o) * Math.PI / 180, hi = lo + (DNC_TURN.n - 1) * DNC_TURN.step * Math.PI / 180;
  let d = a - dncHeadRest(o); d = Math.atan2(Math.sin(d), Math.cos(d));
  return clamp(d, lo, hi);
}
// the angle to you, folded into the firing cone (from above the turret it holds the nearer edge of the cone)
function dncConeAim(o) {
  const [hx, hy] = dncHeadAt(o); let a = Math.atan2(player.y - hy, player.x - hx);
  if (a < -Math.PI / 2) a += TAU;
  return clamp(a, DNC_CONE[0], DNC_CONE[1]);
}
function dncHeadAim(o, dt) {
  const want = o.sw ? o.sw.want : o.parent.holding && player.alive ? dncHeadRot(o, dncConeAim(o)) : 0;
  o.rot = (o.rot || 0) + (want - (o.rot || 0)) * Math.min(1, dt * (o.sw ? 12 : 2.2));   // a heavy turret: it eases round, faster mid-sweep
  o.kick = Math.max(0, (o.kick || 0) - dt * 5);
}
// the sweep: the head winds back to one edge of a fan aimed at you (a beat to read it), then drags its barrels across,
// firing as it goes, each shell a little faster than the last, so the line curls into a hook that closes on where you
// were. Paired heads start from opposite edges and alternate, so the two hooks cross. In the bow act each step fires a
// second, slower shell: two hooks, one inside the other.
const DNC_SWEEP = { wind: 0.5, half: 0.42, n: 7, gap: 0.085 };
function dncSweepStart(o) {
  o.n = (o.n || 0) + 1;
  const dir = (o.k.endsWith('2') ? -1 : 1) * (o.n % 2 ? 1 : -1), c = dncConeAim(o), S = DNC_SWEEP;
  const a0 = clamp(c - dir * S.half, DNC_CONE[0], DNC_CONE[1]), a1 = clamp(c + dir * S.half, DNC_CONE[0], DNC_CONE[1]);
  o.sw = { t: -S.wind, a0, a1, i: 0, want: dncHeadRot(o, a0), two: o.parent.act === 3 };
}
function dncSweep(o, dt) {
  const w = o.sw, S = DNC_SWEEP; w.t += dt;
  if (w.t < 0) { w.want = dncHeadRot(o, w.a0); return; }
  const u = Math.min(1, w.t / ((S.n - 1) * S.gap));
  w.want = dncHeadRot(o, w.a0 + (w.a1 - w.a0) * u);
  while (w.i < S.n && w.t >= w.i * S.gap) {
    const [hx, hy] = dncHeadAt(o), g = dncHeadRest(o) + (o.rot || 0), k = w.i / (S.n - 1), sp = 140 + 90 * k;
    wsShell(hx + Math.cos(g) * 50, hy + Math.sin(g) * 50, g, sp);
    if (w.two) wsShell(hx + Math.cos(g) * 50, hy + Math.sin(g) * 50, g, sp * 0.7);
    if (w.i % 2 === 0) { o.kick = 1; sfx.tankGun && gate('dncFlak', 60) && sfx.tankGun(o.x); }
    w.i++;
  }
  if (w.i >= S.n) o.sw = null;
}
function dncHeadDraw(o) {
  const n = DNC_TURN.n, lo = dncHeadLo(o), i = clamp(Math.round(((o.rot || 0) * 180 / Math.PI - lo) / DNC_TURN.step), 0, n - 1);
  const k = 'st_dnc_h_' + o.k + '_' + i; if (!artOk(k)) return;
  const [hx, hy] = dncHeadAt(o), a = dncHeadRest(o) + (lo + i * DNC_TURN.step) * Math.PI / 180, kb = 3 * o.kick * o.kick;
  spr(k, Math.round(hx - Math.cos(a) * kb), Math.round(hy - Math.sin(a) * kb), 1);
}
// a short pulsing plume under a live nacelle: a flicker of warning, then it burns. Dec 8 (Pat's next-round list): drawn
// in stepped pixels on the shared fire ramp (art rule 1 and 7), 1 game unit = 1 art px, no gradients: a white-hot core,
// yellow and orange bands, a dithered red tail; the rows shiver at 15 frames a second like the rest of the pixel art.
const DNC_FIRE = ['#2c0f12', '#4e1514', '#7a1e18', '#a8291a', '#e04a16', '#fa6a1e', '#ff8c26', '#ffaa38', '#ffcc6e', '#ffe2a8', '#fff6dc', '#fffef8'];
function dncPlumeDraw(o) {
  if (!o.parent.holding) return;
  const p = dncPlume(o), x = Math.round(o.x), y = Math.round(o.y + o.h / 2 - 4), hw = Math.round(o.w * 0.2), f = Math.floor(t * 15);
  const hash = (i) => ((i * 73856093) ^ (f * 19349663) ^ (x * 83492791)) >>> 0;
  if (p.warn) {   // the nozzle blinks red-hot before it lights
    const on = f % 2, w = hw - 2;
    ctx.fillStyle = DNC_FIRE[on ? 5 : 3]; ctx.fillRect(x - w, y, w * 2, 2);
    ctx.fillStyle = DNC_FIRE[on ? 7 : 4]; ctx.fillRect(x - (w >> 1), y, w, 1);
    return;
  }
  if (!p.on) { ctx.fillStyle = DNC_FIRE[3 + (f % 3 === 0)]; ctx.fillRect(x - 2, y, 4, 1); return; }
  const len = p.len;
  for (let r = 0; r < len; r++) {
    const k = r / len, j = hash(r) % 3 === 0 ? 1 : 0;   // near full width all the way: the burn hurts its whole length (dncPlumeHit)
    const wO = Math.max(1, Math.round(hw * (1 - 0.25 * k)) - j), wI = Math.round(wO * (0.62 - 0.4 * k)), wC = Math.round(wO * (0.3 - 0.3 * k));
    if (k > 0.86 && (r + (hash(r) & 1)) % 2) continue;                       // the tail breaks up into a dither
    ctx.fillStyle = DNC_FIRE[k < 0.35 ? 6 : k < 0.6 ? 5 : k < 0.8 ? 4 : 3]; ctx.fillRect(x - wO, y + r, wO * 2, 1);
    if (wI > 0) { ctx.fillStyle = DNC_FIRE[k < 0.3 ? 9 : k < 0.55 ? 8 : 7]; ctx.fillRect(x - wI, y + r, wI * 2, 1); }
    if (wC > 0) { ctx.fillStyle = DNC_FIRE[k < 0.15 ? 11 : 10]; ctx.fillRect(x - wC, y + r, wC * 2, 1); }
  }
}
// ---------- the break-up: the hull splits into bow, middle and tail, nose first, and they sink away burning ----------
let dncFall = [];
function dncBreakUp(e) {
  const [x0, y0] = dncTop(e);
  dncFall = [[0, 560], [560, 1150], [1150, DNC_H]].map(([r0, r1], i) => ({ r0, r1, x: x0, y: y0, cx: DNC_W / 2, cy: (r0 + r1) / 2, vx: [-14, 10, -6][i], vy: 0, vr: [-0.12, 0.08, -0.05][i], rot: -0.22, sc: 1, age: -i * 0.55, fireT: 0 }));
}
function dncFallUpdate(dt) {
  for (const p of dncFall) {
    p.age += dt; if (p.age < 0) continue;
    p.vy += 70 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.sc = Math.max(0.45, 1 - p.age * 0.12);
    p.fireT -= dt;
    if (p.fireT <= 0 && parts.length < 1100) {
      p.fireT = p.c1 ? 0.12 : 0.05;
      const ly = rand(p.r0, p.r1), lx = p.c1 ? rand(p.c0, p.c1) : rand(60, DNC_W - 60), x = p.x + lx, y = p.y + ly;
      if (y > -20 && y < H + 20) { parts.push({ x, y, vx: rand(-15, 15), vy: rand(-55, -20), life: 0.45, max: 0.45, size: rand(5, 9), kind: 'fire' }); parts.push({ x, y, vx: rand(-10, 10), vy: rand(-40, -15), life: 1.3, max: 1.3, size: rand(8, 14), kind: 'smoke' }); }
      if (Math.random() < 0.06 && y > 0 && y < H) explode(x, y, 1.4);
    }
  }
  dncFall = dncFall.filter(p => p.age < 7);
}
function dncFallDraw() {
  if (!dncFall.length || !artOk('st_dnc_dmg')) return;
  const S = SPR.st_dnc_dmg;
  for (const p of dncFall) {
    ctx.save();
    ctx.translate(p.x + p.cx, p.y + p.cy); ctx.rotate(p.rot); ctx.scale(p.sc, p.sc); ctx.translate(-p.cx, -p.cy);
    ctx.beginPath(); if (p.c1) ctx.rect(p.c0, p.r0, p.c1 - p.c0, p.r1 - p.r0); else ctx.rect(-40, p.r0, DNC_W + 80, p.r1 - p.r0); ctx.clip();
    ctx.imageSmoothingEnabled = false; ctx.drawImage(S.im, 0, 0, DNC_W, DNC_H);
    const fade = Math.min(0.75, (1 - p.sc) * 1.4);
    if (fade > 0.01) { const hz = S.haze || (S.haze = tintOf(S.im, '#782828')); if (hz) { ctx.globalAlpha = fade; ctx.drawImage(hz, 0, 0, DNC_W, DNC_H); } }
    ctx.restore();
  }
}

// ---------- Dec 8 (Pat said yes to my list): once, mid-stage, the Dreadnought's shadow sweeps over you ----------
// After the Halberd fleet the clouds go dark from the bottom up: the ship overtakes you far below the cloud tops, not
// fighting yet, a promise of the boss. Drawn small (it is far below you) so its whole outline reads. Nothing to dodge; drawn over the sky and under everything else.
let dncShade = null;
function dncShadowPass() { dncShade = { t0: t }; tone(48, 3.2, 'sawtooth', 0.05, 30); tone(70, 2.4, 'triangle', 0.04, 44, 0.6); }
function dncShadeDraw() {
  if (!dncShade || !artOk('st_dnc_clean')) return;
  const age = t - dncShade.t0, dur = 7; if (age > dur || age < 0) { if (age > dur) dncShade = null; return; }
  const S = SPR.st_dnc_clean, sh = S.shadow || (S.shadow = tintOf(S.im, '#05070c')); if (!sh) return;
  const sc = 0.6, hh = DNC_H * sc, y = H - (H + hh) * (age / dur), a = Math.min(1, age / 0.8, (dur - age) / 0.8);
  ctx.save(); ctx.globalAlpha = 0.42 * a; ctx.drawImage(sh, 180 - DNC_W * sc / 2 + Math.sin(age * 0.7) * 8, y, DNC_W * sc, hh); ctx.restore();
}

// ---------- Dec 8 (Pat said yes to my list): the act payoff: a burst of medals and a slab of hull tearing away ----------
// When an act's last key part breaks, a spray of medals bursts from the middle of that section (catch them while the
// white fades), and an outer slab of the section, the side Pat last hit, peels off and tumbles away under the ship.
function dncActPayoff(e, a) {
  const [r0, r1] = DNC_BAND[a] || [0, 0]; if (!r1) return;
  const [x0, y0] = dncTop(e), mid = clamp((r0 + r1) / 2, 140 - y0, H - 220 - y0);   // a row of the section that is on screen
  dropBuds({ x: x0 + DNC_W / 2, y: y0 + mid, score: 1, buds: 18, budSpd: 210 });
  const sd = player.x < 180 ? 0 : 1, c0 = sd ? DNC_W - 150 : 0, c1 = sd ? DNC_W : 150, h = 150;
  dncFall.push({ r0: mid - h / 2, r1: mid + h / 2, c0, c1, x: x0, y: y0, cx: (c0 + c1) / 2, cy: mid, vx: sd ? 46 : -46, vy: -20, vr: sd ? 0.9 : -0.9, rot: 0, sc: 1, age: 0, fireT: 0 });
  explode(x0 + (c0 + c1) / 2, y0 + mid, 1.6);
}

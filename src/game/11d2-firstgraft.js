// ---------- THE FIRST GRAFT (v36), the Stage 4 guardian, rebuilt as a multi-part fight ----------
// The hive's first graft was a ship like yours. Here it is your own hull, nose down at you and three times your size,
// with four graft limbs burst out of its wings, curling down round you like ribs. Each limb is your own graft cells
// grown wild over steel bones, and each ends in a twisted copy of one of your weapons.
//  phase 1, the grafts: the hull is shut; tear the limbs off one at a time. Wing guns that bend, a lance that
//    tracks you, seeds that ripen and turn on you, shards that fly wide and come back for you.
//  phase 2, the mirror: bare, the hull holds the place across the screen from you and fires your twin streams back.
//  phase 3, the shell: the hull splits down its seam; the heart inside wraps itself in grafts of its own, and only
//    your released grafts get through.
//  phase 4, the heart: laid bare, it fires on every beat.
// Positions are game units from the hull's centre (design units * 0.85); sprites are drawn at FG2_K.
const FG2_K = ENEMY_S * BOSS_S, FG2_SEG = 24, FG2_EYE = -5.1, FG2_REST = 204;
const FG2_SOCK = [[-95.2, -49.3], [95.2, -49.3], [-52.7, -11.9], [52.7, -11.9]];
// what each limb carries, and how far its head's stem sits from the sprite's pivot
const FG2_W = [{ k: 'wing', stem: 15.3, r: 17 }, { k: 'lance', stem: 25.5, r: 14 }, { k: 'seed', stem: 17, r: 18 }, { k: 'shard', stem: 20.4, r: 17 }];
// limb i: joints from the socket to the head; outer limbs reach wide then curl in, inner ones hang closer
function fg2Limb(e, i) {
  const sd = FG2_SOCK[i][0] > 0 ? 1 : -1, outer = i < 2, L = e.limbs[i];
  const segs = outer ? 4 : 3, curl = outer ? 0.24 : 0.12;
  const base = Math.PI / 2 - sd * (outer ? 0.62 : 0.32) + sd * L.limp * 0.5 - sd * L.reach * 0.35;
  let x = e.x + FG2_SOCK[i][0], y = e.y + FG2_SOCK[i][1];
  const pts = [[x, y]], angs = [];
  for (let k = 0; k < segs; k++) {
    const u = (k + 1) / segs, sway = Math.sin(e.t * (1.1 + i * 0.17) + k * 0.7 + i * 1.9) * 0.18 * u * (1 - L.limp * 0.6);
    const a = base + sd * (curl * k * (1 - L.limp * 0.5)) + sd * sway + L.kick * 0.1 * Math.sin(k + t * 30);
    angs.push(a); x += Math.cos(a) * FG2_SEG; y += Math.sin(a) * FG2_SEG; pts.push([x, y]);
  }
  const a = angs[angs.length - 1], st = FG2_W[i].stem;
  return { pts, angs, hx: x + Math.cos(a) * st, hy: y + Math.sin(a) * st, a, cx: x + Math.cos(a) * (st + 10), cy: y + Math.sin(a) * (st + 10) };
}
// the four twisted weapons, fired from a limb's head
const FG2_FIRE = {
  // your wing guns: angled pairs in a short burst, every shot bending as it flies
  wing(n, P) {
    const c = aim(P.cx, P.cy), bend = n.alt % 2 ? 0.55 : -0.55;
    for (let j = 0; j < 5; j++) later(j * 0.12, () => { if (n.dead) return; const Q = fg2Limb(n.parent, n.i), cc = c + (j - 2) * 0.05; for (const s of [-1, 1]) eshotX(Q.cx + s * 6, Q.cy, cc + s * 0.16, 175, { look: 1, av: bend, avT: 0.9 }); });
    return 3.0;
  },
  // your lance: a beam that follows you, then locks and burns, and a line of needles after it
  lance(n, P) {
    laser(n, { ox: P.cx - n.x, oy: P.cy - n.y, warn: 1.1, lock: 0.75, burn: 0.85, w: 5, col: '#9fd8ff' });
    later(2.1, () => { if (!n.dead) { const Q = fg2Limb(n.parent, n.i); rod(Q.cx, Q.cy, aim(Q.cx, Q.cy), 6, 110, 210, false, { look: 5 }); } });
    return 3.6;
  },
  // your seeds: a ring sown round the head that slows, ripens, and turns on you all at once
  seed(n, P) {
    stopAim(P.cx, P.cy, 9, 105, n.alt * 0.35, 1.15, 150);
    return 3.3;
  },
  // your released grafts: shards thrown wide that stop, find you and come back
  shard(n, P) {
    const sd = FG2_SOCK[n.i][0] > 0 ? 1 : -1;
    for (let j = 0; j < 6; j++) { const a = Math.PI / 2 + sd * (0.5 + j * 0.28); eshotX(P.cx, P.cy, a, 170, { look: 5, acc: -230, minS: 15, stop: 0.75 + j * 0.06, goS: 205 }); }
    return 2.9;
  },
};
function fg2Live(e) { return enemies.filter(o => o.parent === e && o.type === 'fg_limb' && !o.dead); }
function startFirstGraft() {
  holdTimeline = true;
  const m = spawn({ type: 'firstgraft', name: 'THE FIRST GRAFT', song: 'bfirst', x: 180, y: -200, hp: 0, maxhp: 0, boss: true, big: true, score: 80000, phase: 'enter', stage: 1, stages: 4, shotT: 2, t2: 2, t3: 1, burst: 0, mirX: 180, childMax: 0, split: 0,
    limbs: [0, 1, 2, 3].map(() => ({ limp: 0, reach: 0, kick: 0, dead: false })),
    boxes: [[0, -10 / FG2_K, 40 / FG2_K], [0, 60 / FG2_K, 14 / FG2_K]],
    update(e, dt) {
      e.t += dt;
      for (const L of e.limbs) { if (L.dead) L.limp = Math.min(1, L.limp + dt * 1.4); L.kick = Math.max(0, L.kick - dt * 3); L.reach += ((L.want || 0) - L.reach) * Math.min(1, dt * 4); }
      const wantSplit = e.stage === 3 ? 30 : e.stage === 4 ? 52 : 0;
      e.split += (wantSplit - e.split) * Math.min(1, dt * 1.6);
      if (e.phase === 'enter') {
        e.y += (FG2_REST - e.y) * Math.min(1, dt * 0.8); e.invuln = true;
        if (e.y > FG2_REST - 8 && !(cine && cine.t < CINE_LEN)) {
          e.phase = 'fight'; e.t = 0; e.childMax = 4 * 60;
          showBanner('THE GRAFTS', 'EACH ONE CARRIES A WEAPON OF YOURS. TEAR THEM OFF', '#ff6b7e', 2.4);
          for (let i = 0; i < 4; i++) spawn({ type: 'fg_limb', part: true, bigPart: true, parent: e, i, x: e.x, y: e.y, hp: 60, score: 5000, fireT: 1.2 + i * 0.8, alt: 0, boxes: [[0, 0, FG2_W[i].r / FG2_K]],
            update(n, dt) {
              const mm = n.parent, P = fg2Limb(mm, n.i); n.x = P.cx; n.y = P.cy; n.a = P.a;
              n.boxes = [[0, 0, FG2_W[n.i].r]];
              n.fireT -= dt;
              mm.limbs[n.i].want = n.fireT < 0.5 ? 1 : 0;   // a limb draws back, then thrusts out as it fires
              if (n.fireT <= 0 && n.y < 470) {
                const left = fg2Live(mm).length;
                n.alt++; mm.limbs[n.i].kick = 1;
                n.fireT = FG2_FIRE[FG2_W[n.i].k](n, P) * (left >= 3 ? 1 : left === 2 ? 0.8 : 0.62);
              }
            },
            onDeath(n) {
              const mm = n.parent; explode(n.x, n.y, 1.6, '#ff6b7e'); spark(n.x, n.y, 14, '#9fd8ff', 150);
              mm.limbs[n.i].dead = true; shake = Math.max(shake, 0.3);
              hazards = hazards.filter(h => h.src !== n);
              if (!fg2Live(mm).some(o => o !== n)) fg2Mirror(mm);
              else showToast('A GRAFT TEARS FREE', '#ff8f9a');
            },
            draw() {} });
        }
        return;
      }
      e.shotT -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.stage === 1) {
        e.x = 180 + Math.sin(e.t * 0.35) * 18; e.y = FG2_REST + Math.sin(e.t * 0.6) * 6;
        // the eye throws a slow fan now and then while its limbs work
        if (e.shotT <= 0) { e.shotT = 2.6; const c = aim(e.x, e.y + FG2_EYE); for (const k of [-0.3, 0, 0.3]) eshotX(e.x, e.y + FG2_EYE + 20, c + k, 110, { look: 2 }); }
        // Dec 4 (Pat: fill the thin stretches): the heart beats out a ring of seeds every fourth beat, lurching on the
        // pulse, with a door toward you that swings a step each time, and flukes swim in off the walls to slow you
        if (onBeat(e, 4)) fgPulseRing(e, 20, 0.32);
        e.fkT = (e.fkT ?? 2) - dt;
        if (e.fkT <= 0) { e.fkT = 3; e.fkN = (e.fkN || 0) + 1; gFlukes(170 + (e.fkN % 3) * 50, 72); }
      } else if (e.stage === 2) {
        // across from you, lagging a little, firing your twin streams out of its nose
        e.mirX += ((W - player.x) - e.mirX) * Math.min(1, dt * 2.2);
        e.x = clamp(e.mirX, 96, W - 96); e.y = FG2_REST + Math.sin(e.t * 1.2) * 8;
        e.burst = (e.t % 2.2) < 1.3;
        if (e.burst && e.shotT <= 0) { e.shotT = 0.13; for (const s of [-8, 8]) eshotX(e.x + s, e.y + 100, Math.PI / 2, 250, null); }
        if (e.t2 <= 0) { e.t2 = 2.6; e.alt = (e.alt || 0) + 1; if (e.alt % 3 === 0) fgScissors(e, 40); else fgCross(e.x, e.y + 30, 44); }
        // Dec 4 (Pat: fill the thin stretches): the twin beats out bone rings with a door on you, and flukes curl in to
        // slow you, so its mirrored streams are harder to stay clear of
        if (onBeat(e, 6)) fgPulseRing(e, 18, 0.34);
        e.fkT = (e.fkT ?? 2.5) - dt;
        if (e.fkT <= 0) { e.fkT = 3.4; e.fkN = (e.fkN || 0) + 1; gFlukes(200 + (e.fkN % 2) * 60, 70); }
        // the torn sockets still spit
        if (e.t3 <= 0) { e.t3 = 1.7; e.sk = ((e.sk || 0) + 1) % 4; const [sx, sy] = FG2_SOCK[e.sk], x = e.x + sx, y = e.y + sy; const c = aim(x, y); for (const k of [-0.12, 0, 0.12]) eshotX(x, y, c + k, 120, { look: 1 }); }
      } else if (e.stage === 3) {
        e.x = 180 + Math.sin(e.t * 0.5) * 40; e.y = FG2_REST + Math.sin(e.t * 0.9) * 10;
        // long, slow seed lines down the lanes in order: food for your shell, the only thing that hurts it now
        if (e.shotT <= 0) {
          e.shotT = 0.6; e.lane = (e.lane || 0) + 1;
          const k = e.lane % 8, li = k < 5 ? k : 8 - k, lx = 48 + li * 66, y0 = e.y + FG2_EYE + 24;
          rod(e.x, y0, Math.atan2(H + 40 - y0, lx - e.x), 10, 58, 118);
        }
        if (e.t2 <= 0) { e.t2 = 8; e.abS = -(e.abS || 1); antibody(e.x + e.abS * 40); }
        if (e.t > 24 && e.needRelease) { e.needRelease = false; e.wilted = true; showToast('THE SHELL IS WILTING. ANY SHOT HURTS IT NOW', '#ffd79a'); }
      } else {
        e.x = 180 + Math.sin(e.t * 0.7) * 44; e.y = FG2_REST + Math.sin(e.t * 1.4) * 10;
        const hy = e.y + FG2_EYE;
        if (onBeat(e)) {
          const n = e.beatN;
          if (n % 2 === 0) fgCross(e.x, hy + 10, 30);
          if (n % 8 === 4) fgWalls(Math.max(260, player.y - 60), 2);
          if (n % 16 === 8) fgScissors(e, FG2_EYE);
        }
        if (e.t3 <= 0) { e.t3 = 0.09; fgMirrorSpiral(e.x, hy, e.t, 112); }
        // the parted halves fire inward needles from their gun fairings
        if (e.shotT <= 0) { e.shotT = 1.6; for (const s of [-1, 1]) { const x = e.x + s * (e.split + 50), y = e.y - 10; eshotX(x, y, aim(x, y), 150, { look: 5 }); } }
      }
    },
    onZero(e) {
      if (e.stage === 2) {
        e.stage = 3; e.hp = e.maxhp = 90; e.needRelease = true; e.t = 0; e.shotT = 1; e.t2 = 4; e.t3 = 2; e.lane = 0;
        e.boxes = [[0, FG2_EYE, 24]];
        cancelBullets(); hazards = []; flash = Math.max(flash, 0.3); shake = Math.max(shake, 0.6); bigBlast(e.x, e.y + FG2_EYE, 24, 5);
        for (let i = 0; i < FG_PLATES; i++) spawn({ type: 'fgplate', part: true, parent: e, i, x: e.x, y: e.y, hp: 9999, invuln: true, score: 0, fireT: 1 + i * 0.4, boxes: [[0, 0, 9]],
          update(c, dt) {
            c.t += dt; const P = fgPlatePos(c); c.x = P.x; c.y = P.y + FG2_EYE; c.fireT -= dt;
            if (c.parent.dead || c.parent.stage !== 3) { c.dead = true; explode(c.x, c.y, 0.9); return; }
            if (c.fireT <= 0) { c.fireT = 2.6; for (const k of [-0.25, 0, 0.25]) eshotX(c.x, c.y, P.a + k, 70, { acc: 25, maxS: 130 }); }
          }, draw: drawFgPlate });
        showBanner('THE SHELL', 'ONLY YOUR RELEASED GRAFTS CAN HURT IT', '#9fd8ff', 3);
        return true;
      }
      if (e.stage === 3) {
        e.stage = 4; e.hp = e.maxhp = 260; e.needRelease = false; e.t = 0; e.t3 = 1; e.shotT = 2;
        cancelBullets(); flash = Math.max(flash, 0.5); shake = Math.max(shake, 0.6); bigBlast(e.x, e.y + FG2_EYE, 30, 6);
        showBanner('THE HEART', 'IT BEATS IN TIME. SO DOES ITS FIRE', '#ff5a6e', 2.4);
        return true;
      }
      return false;
    },
    onDeath(e) {
      for (const o of enemies) if (o !== e && !o.dead) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
      hazards = []; flash = Math.max(flash, 1);
      for (const s of [-1, 1]) bigBlast(e.x + s * (e.split + 50), e.y - 20, 30, 8);
      bigBlast(e.x, e.y + FG2_EYE, 50, 20); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawFirstGraftV36 });
  bossRef = m;
  bossIntro(m, 'STAGE 4 GUARDIAN', 'The first ship the hive ever grafted', '#ff6b7e');
}
// the last limb torn off: the hull wakes and mirrors you
function fg2Mirror(e) {
  e.stage = 2; e.invuln = false; e.childMax = 0; e.hp = e.maxhp = 240; e.t = 0; e.shotT = 1; e.t2 = 2; e.t3 = 2; e.mirX = e.x;
  cancelBullets(); hazards = []; shake = Math.max(shake, 0.5); flash = Math.max(flash, 0.3);
  showBanner('THE MIRROR', 'IT FOLLOWS YOU ACROSS THE SCREEN', '#ff6b7e', 2.2);
}
// ---------- drawing ----------
function fgSpr(k, x, y, rot, sc) { ctx.save(); ctx.translate(x, y); ctx.scale(FG2_K * (sc || 1), FG2_K * (sc || 1)); spr(k, 0, 0, 1, rot || 0.0001); ctx.restore(); }
function fgGlow(k, x, y, rot, a) { if (!artOk(k)) return; ctx.save(); ctx.translate(x, y); ctx.scale(FG2_K, FG2_K); sprGlow(k, 0, 0, 1, rot || 0.0001, a); ctx.restore(); }
function drawFirstGraftV36(e) {
  if (!artOk('st_fg_hullL')) { fallbackBlob(e.x, e.y, 40, '#c8d0d8'); return true; }
  const st = e.stage, hy = e.y + FG2_EYE, sp = e.split;
  // engine flames at the stern
  for (const s of [-1, 1]) glowDot(e.x + s * (13.6 + sp), e.y - 112, 8 + Math.sin(t * 24 + s) * 1.5, 'rgba(255,170,90,0.5)');
  // the heart between the halves, once they part
  if (sp > 1) {
    const b = 1 + (st === 4 ? 0.12 : 0.06) * beatPulse;
    ctx.globalCompositeOperation = 'lighter';
    if (PIX) pxGlow(e.x, hy, (st === 4 ? 56 : 40) * b, 'rgba(255,60,90,' + (0.3 + 0.3 * beatPulse).toFixed(2) + ')');
    ctx.globalCompositeOperation = 'source-over';
    fgSpr('st_fg_heart2', e.x, hy + 4, Math.sin(t * 3) * 0.03, (st === 4 ? 1 : 0.85) * b);
    if (st === 3) {
      ctx.fillStyle = '#9fd8ff';
      for (let i = 0; i < 18; i++) { const a = e.t * 0.6 + i * TAU / 18; ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 5 + i); if (PIX) pxDisc(e.x + Math.cos(a) * 46 * BOSS_GROW, hy + Math.sin(a) * 42 * BOSS_GROW, 1.5); }
      ctx.globalAlpha = 1;
      if (PIX) { ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 4); pixText('RELEASE', e.x, hy + 70 * BOSS_GROW, 8, 'rgba(255,215,154,0.9)', 'center'); ctx.globalAlpha = 1; }
    }
  }
  // the hull, its halves parting along the seam
  const ga = st === 2 && e.burst ? 0.8 : 0.35 + 0.2 * Math.sin(t * 3);
  fgSpr('st_fg_hullL', e.x - sp, e.y, 0); fgSpr('st_fg_hullR', e.x + sp, e.y, 0);
  fgGlow('st_fg_hullL_glow', e.x - sp, e.y, 0, ga); fgGlow('st_fg_hullR_glow', e.x + sp, e.y, 0, ga);
  if (st <= 2) heartGlow(e.x, hy, 13 + 3 * beatPulse, 0.25 + 0.2 * beatPulse);
  // the graft limbs, over the wings: segments from the head back to the socket, then the weapon
  if (e.phase === 'fight' || e.phase === 'enter') {
    const heads = []; for (const o of enemies) if (o.parent === e && o.type === 'fg_limb' && !o.dead) heads[o.i] = o;
    for (let i = 0; i < 4; i++) {
      const L = e.limbs[i]; if (L.dead && st >= 3) continue;
      const P = fg2Limb(e, i), n = heads[i], live = n || e.phase === 'enter';
      const segs = live ? P.angs.length : 2, ox = i % 2 ? sp : -sp;
      for (let k = segs - 1; k >= 0; k--) fgSpr('st_fg_seg', P.pts[k][0] + ox, P.pts[k][1], P.angs[k]);
      if (live) {
        const w = FG2_W[i].k, hot = n && n.fireT < 0.6;
        fgSpr('st_fg_' + w, P.hx + ox, P.hy, P.a - Math.PI / 2, 1 + 0.06 * L.kick);
        fgGlow('st_fg_' + w + '_glow', P.hx + ox, P.hy, P.a - Math.PI / 2, hot ? 0.9 : 0.3 + 0.15 * Math.sin(t * 4 + i));
        if (hot) glowDot(P.cx + ox, P.cy, 6 + 10 * (0.6 - n.fireT), 'rgba(160,220,255,0.6)');
      } else if (Math.random() < 0.05) { const [x, y] = P.pts[2]; spark(x + ox, y, 1, '#ff8f9a', 40); }
    }
  }
  return true;
}
// Dec 4: a ring of seeds on the heartbeat from the heart's eye, with a door toward you that swings a step each time
function fgPulseRing(e, n, door) {
  const m = (e.prN = (e.prN || 0) + 1), x = e.x, y = e.y + FG2_EYE + 16, c = aim(x, y) + [0, 0.2, 0.4, 0.2, 0, -0.2, -0.4, -0.2][m % 8], k = s4k();
  for (let i = 0; i < n; i++) {
    const a = c + (i + 0.5) * TAU / n; if (Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) < door) continue;
    s4seed(x, y, a, 70, m % 2 ? S4_BONE : '', { pulse: 124 * k });
  }
}

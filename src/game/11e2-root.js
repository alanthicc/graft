// ---------- THE ROOT (v36), the last guardian, in place of the petal crown ----------
// The seed the hive grew its mind from, hanging off a great stalk out of the top of the screen. A violet chitin seed
// sheathed in four husk leaves, with four jointed root limbs hanging from its flanks, each ending in a thorn bulb.
//  phase 1, the roots: the limbs sway and now and then one lashes in across the screen. The bulbs open one at a
//    time, peeling back on an eye of the mind that sprays curling thorn vines; only an open bulb can be shot.
//  phase 2, the husk: the leaves part one at a time and the mind fires out through the gap; an open leaf can be
//    shot off. A torn-off leaf leaves its gap open for good.
//  phase 3, the mind: bare, it runs through every figure the hive knows.
//  phase 4, the root: a great cross of light turns over the whole screen while it sings.
// Positions are game units from the seed's centre (design units * 0.85); sprites are drawn at RT_K.
const RT_K = ENEMY_S * BOSS_S, RT_SEGS = 5, RT_SEG = 20.4, RT_BULB = 18.7, RT_LEAF_A = Math.PI / 4;
const RT_SOCK = [[-25.5, 5.1], [25.5, 5.1], [-17.9, 23.8], [17.9, 23.8]];
// limb i: its joints from the socket to the bulb, and the heading of each segment
function rtLimb(e, i) {
  const sd = RT_SOCK[i][0] > 0 ? 1 : -1, outer = i < 2, L = e.limbs[i];
  const base = Math.PI / 2 - sd * (outer ? 0.95 : 0.4) - sd * L.lash * (outer ? 1.05 : 0.7) + sd * L.limp * (outer ? 0.75 : 0.35);
  let x = e.x + RT_SOCK[i][0], y = e.y + RT_SOCK[i][1];
  const pts = [[x, y]], angs = [];
  for (let k = 0; k < RT_SEGS; k++) {
    const u = (k + 1) / RT_SEGS, sway = Math.sin(e.t * (0.9 + i * 0.13) + k * 0.6 + i * 1.7) * 0.26 * u * (1 - L.limp * 0.7);
    const a = base + sd * sway + sd * L.lash * 0.18 * u;
    angs.push(a); x += Math.cos(a) * RT_SEG; y += Math.sin(a) * RT_SEG; pts.push([x, y]);
  }
  const a = angs[angs.length - 1];
  return { pts, angs, bx: x + Math.cos(a) * RT_BULB, by: y + Math.sin(a) * RT_BULB, ba: a };
}
// a thorn vine: a crimson tendril shot that curls as it flies
function rtVine(x, y, a, spd, curl) { return eshotX(x, y, a, spd, { look: 6, av: curl, avT: 0.9 }); }
// a branch: a crystal that splits twice on the way down, ending in thorns, in place of the old orb trees
function rtBranch(x, y, a, spd, depth) {
  eshotX(x, y, a, spd, { look: 3, pop: 0.62, onPop: (s) => { for (const k of [-1, 1]) { if (depth > 1) rtBranch(s.x, s.y, s.ang + k * 0.36, spd * 0.92, depth - 1); else eshotX(s.x, s.y, s.ang + k * 0.36, spd * 0.9, { look: 1 }); } } });
}
function rtRunner(x, y, a, dir) { for (let i = 0; i < 7; i++) later(i * 0.06, () => { if (bossRef && !bossRef.dead) eshotX(x, y, a, 120, { look: 1, av: dir * 0.9, avT: 0.8 }); }); later(0.5, () => { if (bossRef && !bossRef.dead) rtBranch(x, y, a + dir * 0.4, 120, 2); }); }
function rtBloom(x, y, a) {
  for (let k = -2; k <= 2; k++) rtVine(x, y, a + k * 0.32, 110 - Math.abs(k) * 6, (k < 0 ? -1 : 1) * (0.9 + Math.abs(k) * 0.25));
  const c = aim(x, y); for (const k of [-0.1, 0.1]) eshotX(x, y, c + k, 150, { look: 5 });
}
function startRoot() {
  holdTimeline = true;
  const m = spawn({ type: 'root', name: 'THE ROOT', song: 'broot', x: 180, y: -160, hp: 0, maxhp: 0, boss: true, big: true, score: 120000, phase: 'enter', stage: 1, shotT: 1, t2: 2, t3: 1, spin: 0, crossA: Math.PI / 4, pat: 0, patT: 0, childMax: 0,
    limbs: [0, 1, 2, 3].map(() => ({ lash: 0, lashV: 0, limp: 0 })), bloomT: 2.2, bloomI: 0, lashT: 6, leafT: 2, leafI: 0, leaves: [], open: [0, 0, 0, 0],
    boxes: [[0, 0, 34 / RT_K]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.4;
      // limbs: a lash swings a limb in toward the middle and back
      for (const L of e.limbs) {
        if (L.lashV) { L.lash += L.lashV * dt; if (L.lash >= 1) { L.lash = 1; L.lashV = -0.7; } if (L.lash <= 0) { L.lash = 0; L.lashV = 0; } }
        if (L.dead) L.limp = Math.min(1, L.limp + dt * 1.2);
      }
      for (let k = 0; k < 4; k++) { const want = e.leaves[k] && !e.leaves[k].dead && e.leaves[k].openT > 0 ? 1 : 0; e.open[k] += (want - e.open[k]) * Math.min(1, dt * 7); }
      if (e.phase === 'enter') {
        e.y += (150 - e.y) * Math.min(1, dt * 0.8); e.invuln = true;
        if (e.y > 142 && !(cine && cine.t < CINE_LEN)) {
          e.phase = 'fight'; e.t = 0; e.childMax = 4 * 50;
          showBanner('THE ROOTS', 'SHOOT THE BULBS WHEN THEY OPEN', '#a98bff', 2.2);
          for (let i = 0; i < 4; i++) spawn({ type: 'rt_bulb', part: true, bigPart: true, parent: e, i, x: e.x, y: e.y, hp: 50, score: 4000, invuln: true, openT: 0, boxes: [[0, 0, 15 / RT_K]],
            update(n, dt) {
              const P = rtLimb(n.parent, n.i); n.x = P.bx; n.y = P.by; n.a = P.ba;
              n.peel = (n.peel || 0) + ((n.openT > 0 ? 1 : 0) - (n.peel || 0)) * Math.min(1, dt * 8);
              if (n.openT > 0) {
                n.openT -= dt; n.invuln = false; n.vT = (n.vT ?? 0.3) - dt;
                if (n.vT <= 0 && n.y < 470) { n.vT = 1.1; rtBloom(n.x, n.y, n.a); }
              } else { n.invuln = true; n.vT = 0.3; }
            },
            onDeath(n) {
              const mm = n.parent; explode(n.x, n.y, 1.5, '#ff4048'); spark(n.x, n.y, 12, '#e6dcff', 140);
              mm.limbs[n.i].dead = true; mm.limbs[n.i].lashV = -0.7;
              if (!enemies.some(o => o.parent === mm && o.type === 'rt_bulb' && !o.dead && o !== n)) rtHusk(mm);
              else showToast('A ROOT WITHERS', '#a98bff');
            },
            draw() {} });
        }
        return;
      }
      e.x = 180 + Math.sin(e.t * 0.3) * (e.stage <= 2 ? 22 : e.stage === 3 ? 50 : 30);
      e.y = 150 + Math.sin(e.t * 0.55) * 10;
      e.shotT -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.stage === 1) {
        const bulbs = enemies.filter(o => o.parent === e && o.type === 'rt_bulb' && !o.dead);
        // the bulbs open in turn; with two or fewer left they open together
        e.bloomT -= dt;
        if (e.bloomT <= 0 && bulbs.length) {
          e.bloomT = bulbs.length > 2 ? 3.6 : 4.6;
          const pick = bulbs.length > 2 ? [bulbs[e.bloomI++ % bulbs.length]] : bulbs;
          for (const b of pick) { b.openT = 3.1; spark(b.x, b.y, 6, '#ff8090', 90); }
          sfx.ping();
        }
        // now and then a limb lashes in across the screen
        e.lashT -= dt;
        if (e.lashT <= 0) { e.lashT = 5.5; const live = e.limbs.map((L, i) => i).filter(i => !e.limbs[i].dead && !e.limbs[i].lashV); if (live.length) e.limbs[live[(Math.random() * live.length) | 0]].lashV = 1.6; }
        // the seed throws branches that split on the way down
        if (e.shotT <= 0) { e.shotT = 2.3; e.alt = (e.alt || 0) + 1; const c = aim(e.x, e.y); for (const k of [-0.5, 0.5]) rtBranch(e.x, e.y + 30, c + k + (e.alt % 2 ? 0.12 : -0.12), 98, 2); }
      } else if (e.stage === 2) {
        const live = e.leaves.filter(o => !o.dead);
        // the leaves part in opposite pairs (all at once when two or fewer are left), and the mind fires out through
        // every gap: a beam that sweeps out of a lower gap, curling vine sprays out of an upper one
        e.leafT -= dt;
        if (e.leafT <= 0 && live.length) {
          e.leafT = 3.4;
          const k0 = e.leafI++ % 2, pick = live.length > 2 ? live.filter(n => n.k % 2 === k0) : live;
          for (const n of (pick.length ? pick : live)) {
            n.openT = 2.8; n.fT = 0.35;
            const a = RT_LEAF_A + n.k * Math.PI / 2;
            if (Math.sin(a) > 0) laser(e, { ox: Math.cos(a) * 24, oy: Math.sin(a) * 26, a: a - (n.k ? -1 : 1) * 0.35, av: (n.k ? -1 : 1) * 0.42, warn: 0.75, burn: 1.7, w: 4, col: '#a98bff', quiet: n !== pick[0] });
          }
          sfx.ping();
        }
        for (let k = 0; k < 4; k++) {
          const n = e.leaves[k], a = RT_LEAF_A + k * Math.PI / 2;
          const gone = n.dead, opening = !gone && n.openT > 0;
          if (opening || gone) {
            n.fT = (n.fT ?? 1) - dt;
            if (n.fT <= 0) {
              n.fT = gone ? 0.9 : Math.sin(a) > 0 ? 0.5 : 0.95;
              const x = e.x + Math.cos(a) * 22, y = e.y + Math.sin(a) * 24;
              if (gone) for (const c of [-1, 1]) rtVine(x, y, a + c * 0.25, 100, c * 1.2);
              else if (Math.sin(a) > 0) for (let j = 0; j < 4; j++) later(j * 0.07, () => { if (bossRef === e) eshotX(x, y, a + (j - 1.5) * 0.06, 150, { look: 1 }); });
              else rtBloom(x, y, a + (k === 2 ? -1 : 1) * 1.6);
            }
          }
        }
        // between the leaves, the mind spins a double spiral of thorns, turning the other way every few seconds
        if (e.t3 <= 0) {
          e.t3 = 0.15; e.spA = (e.spA || 0) + (Math.floor(e.t / 4.5) % 2 ? -0.23 : 0.23);
          for (const o of [0, Math.PI]) eshotX(e.x, e.y + 6, e.spA + o, 92, { look: 1 });
        }
        // a ring that stops, hangs, and turns on you; and the splitting branches
        if (e.t2 <= 0) { e.t2 = 5.2; stopAim(e.x, e.y + 10, 10, 110, Math.random() * TAU, 1.1, 150); }
        if (e.shotT <= 0) { e.shotT = 2.9; const c = aim(e.x, e.y); for (const k of [-0.42, 0, 0.42]) rtBranch(e.x, e.y + 34, c + k, 96, 2); }
      } else if (e.stage === 3) {
        // every figure it knows, a few seconds each
        e.patT += dt;
        if (e.patT > 7) { e.pat = (e.pat + 1) % 4; e.patT = 0; e.shotT = 0.6; e.t2 = 1; e.t3 = 1.2; }
        if (e.pat === 0) {
          if (e.shotT <= 0) { e.shotT = 0.9; e.rs = -(e.rs || 1); rtRunner(e.x + e.rs * 24, e.y + 10, Math.PI / 2 - e.rs * 0.9, e.rs); }
          if (e.t2 <= 0) { e.t2 = 2.4; rtBranch(e.x, e.y + 16, aim(e.x, e.y), 110, 3); }
        } else if (e.pat === 1) {
          if (e.t2 <= 0) { e.t2 = 3.4; e.cor = !e.cor; if (e.cor) { corridor(7, { col: '#a98bff', burn: 1.2 }); e.shotT = Math.max(e.shotT, 2.6); } else laserBars(9, { col: '#a98bff', burn: 0.9 }); }
          if (e.shotT <= 0) { e.shotT = 1.3; hatch(72, 48, (e.hk = ((e.hk ?? -12) + 12) % 36)); }
        } else if (e.pat === 2) {
          if (e.shotT <= 0) { e.shotT = 1.7; e.alt = (e.alt || 0) + 1; for (let k = -2; k <= 2; k++) rtBranch(e.x, e.y + 14, Math.PI / 2 + k * 0.42 + (e.alt % 2 ? 0.21 : 0), 92, 3); }
          if (e.t3 <= 0) { e.t3 = 2.2; const c = aim(e.x, e.y); for (let i = -2; i <= 2; i++) rtVine(e.x, e.y + 20, c + i * 0.18, 150, i * 0.4); }
        } else {
          if (e.t2 <= 0) { e.t2 = 4.4; const dir = (e.patN = -(e.patN || 1)); for (let i = 0; i < 2; i++) laser(e, { a: aim(e.x, e.y) + Math.PI / 4 + i * Math.PI / 2, av: dir * 0.4, warn: 1.2, burn: 2.4, w: 3, col: '#ff6070', quiet: i > 0 }); }
          if (e.shotT <= 0) { e.shotT = 1.1; e.rs = -(e.rs || 1); rtRunner(e.x, e.y + 10, Math.PI / 2 + e.rs * 0.5, -e.rs); }
        }
      } else {
        // the cross: four great beams turning over the whole screen, with breaths between, and the seed singing
        if (e.t2 <= 0) {
          e.t2 = 5.2; const dir = (e.crossN = (e.crossN || 0) + 1) % 2 ? 1 : -1;
          for (let i = 0; i < 4; i++) laser(e, { a: e.crossA + i * Math.PI / 2, av: dir * 0.22, warn: 1.3, burn: 3, w: 5, col: '#ffe0e4', quiet: i > 0 });
          e.crossA += dir * 0.22 * 3 + Math.PI / 4;
        }
        if (e.shotT <= 0) { e.shotT = 1.25; e.alt = (e.alt || 0) + 1; rtBranch(e.x, e.y + 14, aim(e.x, e.y) + (e.alt % 2 ? 0.4 : -0.4), 100, 3); }
        if (e.t3 <= 0) { e.t3 = 0.16; rtVine(e.x, e.y, e.t * 2.7, 95, -0.3); }
      }
    },
    rageFire(e) { for (let i = 0; i < 10; i++) rtVine(e.x, e.y, (e.rageRot || 0) + i * TAU / 10, 90, 0.6); },
    onZero(e) {
      if (e.stage !== 3) return false;
      e.stage = 4; e.hp = e.maxhp = 260; e.shotT = 1; e.t2 = 1.5; e.t3 = 1;
      cancelBullets(); hazards = []; flash = Math.max(flash, 0.5); shake = Math.max(shake, 0.6); bigBlast(e.x, e.y, 34, 6);
      showBanner('THE ROOT', 'THE MIND IS LAID BARE', '#f6f0ff', 2.4);
      return true;
    },
    onDeath(e) {
      for (const o of enemies) if (o !== e && !o.dead) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
      hazards = []; flash = Math.max(flash, 1);
      for (let i = 0; i < 4; i++) { const P = rtLimb(e, i); P.pts.forEach((p, k) => later(k * 0.08, () => explode(p[0], p[1], 1, '#a98bff'))); }
      bigBlast(e.x, e.y, 56, 24); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawRootV36 });
  bossRef = m;
  bossIntro(m, 'FINAL GUARDIAN', 'The seed the hive grew its mind from', '#d6c8ff');
}
// every bulb is gone: the husk is the target, leaf by leaf
function rtHusk(e) {
  e.stage = 2; e.childMax = 4 * 45; e.leafT = 1.2; e.t2 = 3; e.t3 = 1.5; e.shotT = 2;
  cancelBullets(); hazards = hazards.filter(h => h.src === e); shake = Math.max(shake, 0.4);
  showBanner('THE HUSK', 'SHOOT THE LEAVES AS THEY PART', '#a98bff', 2.2);
  e.leaves = [0, 1, 2, 3].map(k => spawn({ type: 'rt_leaf', part: true, bigPart: true, parent: e, k, x: e.x, y: e.y, hp: 45, score: 4000, invuln: true, openT: 0, boxes: [[0, 0, 16 / RT_K]],
    update(n, dt) {
      const mm = n.parent, a = RT_LEAF_A + n.k * Math.PI / 2, r = 26 + mm.open[n.k] * 12;
      n.x = mm.x + Math.cos(a) * r; n.y = mm.y + 1.7 + Math.sin(a) * r * 1.1;
      if (n.openT > 0) { n.openT -= dt; n.invuln = false; } else n.invuln = true;
    },
    onDeath(n) {
      const mm = n.parent; explode(n.x, n.y, 1.4, '#a98bff'); spark(n.x, n.y, 10, '#ff4048', 120);
      if (!mm.leaves.some(o => !o.dead && o !== n)) {
        mm.stage = 3; mm.invuln = false; mm.childMax = 0; mm.hp = mm.maxhp = 260; mm.shotT = 1; mm.t2 = 2; mm.t3 = 2; mm.pat = 0; mm.patT = 0;
        cancelBullets(); hazards = []; showBanner('THE MIND', 'STRIKE THE SEED', '#d6c8ff', 2.2);
      } else showToast('THE HUSK TEARS', '#a98bff');
    },
    draw() {} }));
}
// ---------- drawing ----------
function rtSpr(k, x, y, rot, sc) { ctx.save(); ctx.translate(x, y); ctx.scale(RT_K * (sc || 1), RT_K * (sc || 1)); spr(k, 0, 0, 1, rot || 0.0001); ctx.restore(); }
function rtGlow(k, x, y, rot, a) { if (!artOk(k)) return; ctx.save(); ctx.translate(x, y); ctx.scale(RT_K, RT_K); sprGlow(k, 0, 0, 1, rot || 0.0001, a); ctx.restore(); }
function drawRootV36(e) {
  if (!artOk('st_rt_seed')) { fallbackBlob(e.x, e.y, 30, '#5a32b0'); return true; }
  const st = e.stage, hot = st === 4 ? 1 : st === 3 ? 0.7 : 0.3;
  // the mind's light behind the seed
  ctx.globalCompositeOperation = 'lighter';
  if (PIX) pxGlow(e.x, e.y, 60 + 18 * hot + 5 * Math.sin(t * 2), 'rgba(200,70,110,' + (0.22 + 0.25 * hot).toFixed(2) + ')');
  ctx.globalCompositeOperation = 'source-over';
  // the limbs, behind the seed: segments from the socket out, then the bulb
  const bulbs = []; for (const o of enemies) if (o.parent === e && o.type === 'rt_bulb' && !o.dead) bulbs[o.i] = o;
  for (let i = 0; i < 4; i++) {
    const P = rtLimb(e, i);
    const b = bulbs[i], segs = b || e.phase !== 'fight' ? RT_SEGS : 2;
    for (let k = segs - 1; k >= 0; k--) rtSpr('st_rt_seg', P.pts[k][0], P.pts[k][1], P.angs[k]);
    if (b) {
      const open = (b.peel || 0) > 0.5;
      rtSpr(open ? 'st_rt_bulb_open' : 'st_rt_bulb', P.bx, P.by, P.ba - Math.PI / 2, 1 + 0.08 * (b.peel || 0));
      if (open) glowDot(P.bx, P.by, 12 + Math.sin(t * 10 + i) * 2, 'rgba(255,70,90,0.5)');
      else if (b.openT <= 0) rtGlow('st_rt_bulb_glow', P.bx, P.by, P.ba - Math.PI / 2, 0.25 + 0.2 * Math.sin(t * 4 + i));
    } else if (st >= 1 && e.phase === 'fight') {
      const [x, y] = P.pts[2]; if (Math.random() < 0.06) spark(x, y, 1, '#ff8090', 40);
    }
  }
  // the seed and the mind
  rtSpr('st_rt_seed', e.x, e.y, 0, 1 + (st >= 3 ? 0.03 * Math.sin(t * (st === 4 ? 12 : 5)) : 0));
  rtGlow('st_rt_seed_glow', e.x, e.y, 0, 0.4 + 0.3 * Math.sin(t * 3) + hot * 0.5);
  if (st >= 3) heartGlow(e.x, e.y + 3.4, 16 + 6 * hot + Math.sin(t * 8) * 3, 0.4 + 0.2 * hot);
  // the husk leaves, while any remain: shut over the mind, parting one at a time
  if (st <= 2) {
    for (let k = 0; k < 4; k++) {
      const n = e.leaves[k]; if (n && n.dead) continue;
      const a = RT_LEAF_A + k * Math.PI / 2, o = e.open[k], r = o * 12;
      const x = e.x + Math.cos(a) * r, y = e.y + 1.7 + Math.sin(a) * r * 1.1;
      rtSpr('st_rt_leaf', x, y, a + o * 0.35 * (k % 2 ? 1 : -1));
      if (o > 0.4) glowDot(e.x + Math.cos(a) * 16, e.y + Math.sin(a) * 18, 10 * o, 'rgba(255,70,90,0.55)');
    }
  }
  return true;
}

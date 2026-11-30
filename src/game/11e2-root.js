// ---------- THE ROOT (v37), the last guardian ----------
// The seed the hive grew its mind from, hanging on a stalk from a crown of roots that fills the top of the screen.
// A violet chitin seed sheathed in four husk leaves, with four jointed root limbs hanging from its flanks, each
// ending in a thorn bulb. Five phases:
//  1, the roots: the limbs sway and lash; the bulbs open in turn on eyes of the mind, and only an open bulb can be shot.
//  2, the husk: the leaves part in pairs and the mind fires out through the gaps; an open leaf can be shot off.
//  3, the mind: bare, it runs two of its figures at once over a steady breath, and the stumps of its roots spit.
//  4, the crown: the seed shuts itself away and the crown above wakes; its eyes open and must be put out.
//  5, the root cut: severed from the crown, the seed swings free and a great cross of light turns over the screen.
// The Root is drawn 1.75x bigger than other bosses at the same texel size (tools/art/fx/root.py, RS). Positions are
// game units from the seed's centre; RT_D turns the art's design units into game units.
const RT_K = ENEMY_S * BOSS_S, RT_S = 1.75, RT_D = 0.85 * RT_S, RT_SEG = 20.4 * RT_S, RT_BULB = 18.7 * RT_S, RT_LEAF_A = Math.PI / 4;
const RT_REST = 252, RT_CROWN_Y = 74, RT_ANCHOR = 34 * RT_D, RT_STUB = 58 * RT_D;
const RT_SOCK = [[-25.5, 5.1], [25.5, 5.1], [-17.9, 23.8], [17.9, 23.8]].map(([x, y]) => [x * RT_S, y * RT_S]);
const RT_NSEG = [4, 4, 3, 3];
const RT_EYES = [[-104, 30], [-56, 38], [56, 38], [104, 30]].map(([x, y]) => [x * RT_D, y * RT_D]);
// the crown sways a little with the seed but much less, so the seed reads as hanging from it
function rtCrown(e) { return [180 + (e.x - 180) * 0.3, RT_CROWN_Y + (e.y - RT_REST - (e.drop || 0)) * 0.25]; }
function rtStalk(e) {
  const [cx, cy] = rtCrown(e), ax = cx, ay = cy + RT_ANCHOR, tx = e.x, ty = e.y - RT_STUB;
  return { ax, ay, tx, ty, mx: (ax + tx) / 2, my: (ay + ty) / 2, a: Math.atan2(ty - ay, tx - ax) };
}
// limb i: its joints from the socket to the bulb, and the heading of each segment
function rtLimb(e, i) {
  const sd = RT_SOCK[i][0] > 0 ? 1 : -1, outer = i < 2, L = e.limbs[i], n = RT_NSEG[i];
  const base = Math.PI / 2 - sd * (outer ? 0.62 : 0.42) - sd * L.lash * (outer ? 0.95 : 0.6) + sd * L.limp * (outer ? 0.75 : 0.35);
  let x = e.x + RT_SOCK[i][0], y = e.y + RT_SOCK[i][1];
  const pts = [[x, y]], angs = [];
  for (let k = 0; k < n; k++) {
    const u = (k + 1) / n, sway = Math.sin(e.t * (0.8 + i * 0.11) + k * 0.6 + i * 1.7) * 0.22 * u * (1 - L.limp * 0.7);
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
  const m = spawn({ type: 'root', name: 'THE ROOT', song: 'broot', x: 180, y: -260, hp: 0, maxhp: 0, boss: true, big: true, score: 150000, phase: 'enter', stage: 1, stages: 5, shotT: 1, t2: 2, t3: 1, spin: 0, crossA: Math.PI / 4, pat: 0, patT: 0, childMax: 0, drop: 0,
    limbs: [0, 1, 2, 3].map(() => ({ lash: 0, lashV: 0, limp: 0 })), bloomT: 2.2, bloomI: 0, lashT: 6, leafT: 2, leafI: 0, leaves: [], open: [0, 0, 0, 0], eyes: [],
    boxes: [[0, 0, 58 / RT_K]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.4;
      // limbs: a lash swings a limb in toward the middle and back
      for (const L of e.limbs) {
        if (L.lashV) { L.lash += L.lashV * dt; if (L.lash >= 1) { L.lash = 1; L.lashV = -0.7; } if (L.lash <= 0) { L.lash = 0; L.lashV = 0; } }
        if (L.dead) L.limp = Math.min(1, L.limp + dt * 1.2);
      }
      for (let k = 0; k < 4; k++) { const want = e.leaves[k] && !e.leaves[k].dead && e.leaves[k].openT > 0 ? 1 : 0; e.open[k] += (want - e.open[k]) * Math.min(1, dt * 7); }
      if (e.phase === 'enter') {
        e.y += (RT_REST - e.y) * Math.min(1, dt * 0.7); e.invuln = true;
        if (e.y > RT_REST - 8 && !(cine && cine.t < CINE_LEN)) {
          e.phase = 'fight'; e.t = 0; e.childMax = 4 * 50;
          showBanner('THE ROOTS', 'SHOOT THE BULBS WHEN THEY OPEN', '#a98bff', 2.2);
          for (let i = 0; i < 4; i++) spawn({ type: 'rt_bulb', part: true, bigPart: true, parent: e, i, x: e.x, y: e.y, hp: 50, score: 4000, invuln: true, openT: 0, boxes: [[0, 0, 26 / RT_K]],
            update(n, dt) {
              const P = rtLimb(n.parent, n.i); n.x = P.bx; n.y = P.by; n.a = P.ba;
              n.peel = (n.peel || 0) + ((n.openT > 0 ? 1 : 0) - (n.peel || 0)) * Math.min(1, dt * 8);
              if (n.openT > 0) {
                n.openT -= dt; n.invuln = false; n.vT = (n.vT ?? 0.3) - dt;
                if (n.vT <= 0 && n.y < 440) { n.vT = 1.1; rtBloom(n.x, n.y, n.a); }
              } else { n.invuln = true; n.vT = 0.3; }
            },
            onDeath(n) {
              const mm = n.parent; explode(n.x, n.y, 1.8, '#ff4048'); spark(n.x, n.y, 14, '#e6dcff', 150);
              mm.limbs[n.i].dead = true; mm.limbs[n.i].lashV = -0.7;
              if (!enemies.some(o => o.parent === mm && o.type === 'rt_bulb' && !o.dead && o !== n)) rtHusk(mm);
              else showToast('A ROOT WITHERS', '#a98bff');
            },
            draw() {} });
        }
        return;
      }
      // the seed sways on its stalk; cut free, it swings wider and hangs a little lower
      if (e.stage === 5) e.drop += (22 - e.drop) * Math.min(1, dt * 1.5);
      e.x = 180 + Math.sin(e.t * 0.3) * (e.stage <= 2 ? 16 : e.stage === 3 ? 30 : e.stage === 4 ? 10 : 46);
      e.y = RT_REST + e.drop + Math.sin(e.t * 0.55) * (e.stage === 5 ? 14 : 8);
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
        if (e.shotT <= 0) { e.shotT = 2.3; e.alt = (e.alt || 0) + 1; const c = aim(e.x, e.y); for (const k of [-0.5, 0.5]) rtBranch(e.x, e.y + 60, c + k + (e.alt % 2 ? 0.12 : -0.12), 98, 2); }
        // the crown drips thorns
        if (e.t3 <= 0) { e.t3 = 1.9; const [cx, cy] = rtCrown(e), x = cx + (Math.random() - 0.5) * 300; eshotX(x, cy + 70, Math.PI / 2 + (Math.random() - 0.5) * 0.3, 70, { look: 5 }); }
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
            if (Math.sin(a) > 0) laser(e, { ox: Math.cos(a) * 40, oy: Math.sin(a) * 44, a: a - (n.k ? -1 : 1) * 0.35, av: (n.k ? -1 : 1) * 0.42, warn: 0.75, burn: 1.7, w: 5, col: '#a98bff', quiet: n !== pick[0] });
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
              const x = e.x + Math.cos(a) * 38, y = e.y + Math.sin(a) * 42;
              if (gone) for (const c of [-1, 1]) rtVine(x, y, a + c * 0.25, 100, c * 1.2);
              else if (Math.sin(a) > 0) for (let j = 0; j < 4; j++) later(j * 0.07, () => { if (bossRef === e) eshotX(x, y, a + (j - 1.5) * 0.06, 150, { look: 1 }); });
              else rtBloom(x, y, a + (k === 2 ? -1 : 1) * 1.6);
            }
          }
        }
        // between the leaves, the mind spins a double spiral of thorns, turning the other way every few seconds
        if (e.t3 <= 0) {
          e.t3 = 0.15; e.spA = (e.spA || 0) + (Math.floor(e.t / 4.5) % 2 ? -0.23 : 0.23);
          for (const o of [0, Math.PI]) eshotX(e.x, e.y + 10, e.spA + o, 92, { look: 1 });
        }
        // a ring that stops, hangs, and turns on you; and the splitting branches
        if (e.t2 <= 0) { e.t2 = 5.2; stopAim(e.x, e.y + 18, 10, 110, Math.random() * TAU, 1.1, 150); }
        if (e.shotT <= 0) { e.shotT = 2.9; const c = aim(e.x, e.y); for (const k of [-0.42, 0, 0.42]) rtBranch(e.x, e.y + 60, c + k, 96, 2); }
      } else if (e.stage === 3) {
        // the mind runs two figures at once, handing one on every few seconds, over a steady breath of seeds; the
        // stumps of its roots spit. Figures are ordered so the lane of beams never runs with the turning cross.
        e.patT += dt;
        if (e.patT > 6) { e.pat = (e.pat + 1) % 5; e.patT = 0; e.fT = [0.6, 1.2]; }
        e.fT = e.fT || [0.6, 1.2];
        const figs = [e.pat, (e.pat + 1) % 5];
        for (let j = 0; j < 2; j++) {
          e.fT[j] -= dt; if (e.fT[j] > 0) continue;
          const f = figs[j];
          if (f === 0) { e.fT[j] = 1.1; e.rs = -(e.rs || 1); rtRunner(e.x + e.rs * 40, e.y + 18, Math.PI / 2 - e.rs * 0.9, e.rs); }
          else if (f === 1) { e.fT[j] = 3.6; e.cor = !e.cor; if (e.cor) corridor(7, { col: '#a98bff', burn: 1.2 }); else laserBars(9, { col: '#a98bff', burn: 0.9 }); }
          else if (f === 2) { e.fT[j] = 2.1; e.alt = (e.alt || 0) + 1; for (let k = -2; k <= 2; k++) rtBranch(e.x, e.y + 24, Math.PI / 2 + k * 0.42 + (e.alt % 2 ? 0.21 : 0), 92, 3); }
          else if (f === 3) { e.fT[j] = 4.6; const dir = (e.patN = -(e.patN || 1)); for (let i = 0; i < 2; i++) laser(e, { a: aim(e.x, e.y) + Math.PI / 4 + i * Math.PI / 2, av: dir * 0.4, warn: 1.2, burn: 2.4, w: 4, col: '#ff6070', quiet: i > 0 }); }
          else { e.fT[j] = 2.3; const c = aim(e.x, e.y); for (let i = -2; i <= 2; i++) rtVine(e.x, e.y + 34, c + i * 0.18, 150, i * 0.4); }
        }
        // the breath: a slow ring of seeds, staggered
        if (e.t2 <= 0) { e.t2 = 2.4; e.br = (e.br || 0) + 1; for (let i = 0; i < 14; i++) eshotX(e.x, e.y, (e.br % 2 ? 0.22 : 0) + i * TAU / 14, 64, { look: 0 }); }
        // the stumps spit rice at you
        if (e.t3 <= 0) {
          e.t3 = 0.95;
          for (const i of [(e.st3 = ((e.st3 || 0) + 1) % 4), (e.st3 + 2) % 4]) {
            const P = rtLimb(e, i), [x, y] = P.pts[2], c = aim(x, y);
            for (const k of [-0.12, 0.12]) eshotX(x, y, c + k, 130, { look: 1 });
          }
        }
      } else if (e.stage === 4) {
        // the crown: the seed is shut away and turns a slow thorn spiral; the crown drops branches while its eyes fire
        if (e.t3 <= 0) { e.t3 = 0.2; e.spA = (e.spA || 0) + 0.19; for (const o of [0, Math.PI]) eshotX(e.x, e.y + 10, e.spA + o, 78, { look: 1 }); }
        if (e.shotT <= 0) { e.shotT = 1.6; const [cx, cy] = rtCrown(e), x = cx + (Math.random() - 0.5) * 280; rtBranch(x, cy + 80, Math.PI / 2 + (Math.random() - 0.5) * 0.4, 84, 2); }
        const live = e.eyes.filter(o => !o.dead);
        e.leafT -= dt;
        if (e.leafT <= 0 && live.length) {
          e.leafT = 3.4; const g = e.leafI++ % 2;
          const pick = live.length > 2 ? live.filter(n => (n.k === 0 || n.k === 3 || n.k === 4) === (g === 0)) : live;
          for (const n of (pick.length ? pick : live)) { n.openT = 2.8; n.fT = 0.3; n.lz = 1; }
          sfx.ping();
        }
      } else {
        // the root cut: four great beams turning over the whole screen, with breaths between, and the seed singing
        if (e.t2 <= 0) {
          e.t2 = 5; const dir = (e.crossN = (e.crossN || 0) + 1) % 2 ? 1 : -1;
          for (let i = 0; i < 4; i++) laser(e, { a: e.crossA + i * Math.PI / 2, av: dir * 0.22, warn: 1.3, burn: 3, w: 6, col: '#ffe0e4', quiet: i > 0 });
          e.crossA += dir * 0.22 * 3 + Math.PI / 4;
        }
        if (e.shotT <= 0) { e.shotT = 1.25; e.alt = (e.alt || 0) + 1; rtBranch(e.x, e.y + 24, aim(e.x, e.y) + (e.alt % 2 ? 0.4 : -0.4), 100, 3); }
        if (e.t3 <= 0) { e.t3 = 0.16; rtVine(e.x, e.y, e.t * 2.7, 95, -0.3); }
        // the crown, blind now, still drips thorns
        e.patT += dt;
        if (e.patT > 2.2) { e.patT = 0; const [cx, cy] = rtCrown(e); for (let i = 0; i < 2; i++) eshotX(cx + (Math.random() - 0.5) * 320, cy + 70, Math.PI / 2, 66, { look: 5 }); }
      }
    },
    rageFire(e) { for (let i = 0; i < 12; i++) rtVine(e.x, e.y, (e.rageRot || 0) + i * TAU / 12, 90, 0.6); },
    onZero(e) {
      if (e.stage !== 3) return false;
      rtCrownWake(e);
      return true;
    },
    onDeath(e) {
      for (const o of enemies) if (o !== e && !o.dead) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
      hazards = []; flash = Math.max(flash, 1);
      for (let i = 0; i < 4; i++) { const P = rtLimb(e, i); P.pts.forEach((p, k) => later(k * 0.08, () => explode(p[0], p[1], 1.2, '#a98bff'))); }
      const [cx, cy] = rtCrown(e);
      for (let i = 0; i < 14; i++) later(0.15 + i * 0.07, () => explode(cx + (i / 13 - 0.5) * 340 + rand(-14, 14), cy + rand(-20, 50), 1.6, i % 2 ? '#a98bff' : '#ff4048'));
      bigBlast(e.x, e.y, 80, 30); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawRootV36 });
  bossRef = m;
  bossIntro(m, 'FINAL GUARDIAN', 'The seed the hive grew its mind from', '#d6c8ff');
}
// the mind is broken: the seed shuts itself away and the crown above opens its eyes, four in the roots and one in
// the knot on the stalk. They open in turns; put them all out and the stalk is cut.
function rtCrownWake(e) {
  e.stage = 4; e.invuln = true; e.hp = 0; e.maxhp = 0; e.childMax = 4 * 35 + 60; e.shotT = 1.5; e.t2 = 2; e.t3 = 1; e.leafT = 1.4; e.leafI = 0;
  cancelBullets(); hazards = []; flash = Math.max(flash, 0.5); shake = Math.max(shake, 0.7); bigBlast(e.x, e.y, 40, 8);
  showBanner('THE CROWN', 'PUT OUT ITS EYES', '#f6f0ff', 2.4);
  e.eyes = [0, 1, 2, 3, 4].map(k => spawn({ type: 'rt_eye', part: true, bigPart: true, parent: e, k, x: e.x, y: 100, hp: k === 4 ? 60 : 35, score: 6000, invuln: true, openT: 0, peel: 0, boxes: [[0, 0, (k === 4 ? 12 : 13) / RT_K]],
    update(n, dt) {
      const mm = n.parent;
      if (n.k < 4) { const [cx, cy] = rtCrown(mm); n.x = cx + RT_EYES[n.k][0]; n.y = cy + RT_EYES[n.k][1]; }
      else { const S = rtStalk(mm); n.x = S.mx; n.y = S.my; }
      n.peel += ((n.openT > 0 ? 1 : 0) - n.peel) * Math.min(1, dt * 8);
      if (n.openT <= 0) { n.invuln = true; return; }
      n.openT -= dt; n.invuln = false; n.fT -= dt;
      if (n.fT > 0) return;
      const outer = n.k === 0 || n.k === 3;
      if (n.k === 4) { n.fT = 1.3; stopAim(n.x, n.y, 12, 105, Math.random() * TAU, 0.9, 150); }
      else if (outer) {
        n.fT = 0.55; const c = aim(n.x, n.y); for (const k of [-0.14, 0, 0.14]) eshotX(n.x, n.y, c + k, 140, { look: 1 });
        if (n.lz) { n.lz = 0; laser(n, { warn: 0.7, lock: 0.45, burn: 1.0, w: 3, col: '#ff6070' }); }
      } else {
        n.fT = 0.42; n.vs = -(n.vs || 1);
        rtVine(n.x, n.y, Math.PI / 2 + n.vs * 0.5, 105, -n.vs * 0.8);
        if (n.lz) { n.lz = 0; rtBloom(n.x, n.y, Math.PI / 2); }
      }
    },
    onDeath(n) {
      const mm = n.parent; explode(n.x, n.y, 1.6, '#ff4048'); spark(n.x, n.y, 14, '#ffd060', 140); shake = Math.max(shake, 0.3);
      if (!mm.eyes.some(o => !o.dead && o !== n)) rtSever(mm);
      else showToast('THE CROWN GOES DARKER', '#a98bff');
    },
    draw() {} }));
}
// every eye is out: the stalk tears and the seed swings free for the last stand
function rtSever(e) {
  e.stage = 5; e.cut = true; e.invuln = false; e.childMax = 0; e.hp = e.maxhp = 280; e.shotT = 1.4; e.t2 = 2.2; e.t3 = 1; e.patT = 0;
  const S = rtStalk(e);
  for (let i = 0; i < 6; i++) later(i * 0.06, () => explode(S.ax + (S.tx - S.ax) * i / 5, S.ay + (S.ty - S.ay) * i / 5, 1.3, i % 2 ? '#a98bff' : '#ff4048'));
  cancelBullets(); hazards = []; flash = Math.max(flash, 0.7); shake = Math.max(shake, 1);
  showBanner('THE ROOT', 'CUT FREE, IT FIGHTS FOR ITS LIFE', '#ffe0e4', 2.4);
}
// every bulb is gone: the husk is the target, leaf by leaf
function rtHusk(e) {
  e.stage = 2; e.childMax = 4 * 45; e.leafT = 1.2; e.t2 = 3; e.t3 = 1.5; e.shotT = 2;
  cancelBullets(); hazards = hazards.filter(h => h.src === e); shake = Math.max(shake, 0.4);
  showBanner('THE HUSK', 'SHOOT THE LEAVES AS THEY PART', '#a98bff', 2.2);
  e.leaves = [0, 1, 2, 3].map(k => spawn({ type: 'rt_leaf', part: true, bigPart: true, parent: e, k, x: e.x, y: e.y, hp: 45, score: 4000, invuln: true, openT: 0, boxes: [[0, 0, 28 / RT_K]],
    update(n, dt) {
      const mm = n.parent, a = RT_LEAF_A + n.k * Math.PI / 2, r = 45 + mm.open[n.k] * 21;
      n.x = mm.x + Math.cos(a) * r; n.y = mm.y + 3 + Math.sin(a) * r * 1.1;
      if (n.openT > 0) { n.openT -= dt; n.invuln = false; } else n.invuln = true;
    },
    onDeath(n) {
      const mm = n.parent; explode(n.x, n.y, 1.6, '#a98bff'); spark(n.x, n.y, 12, '#ff4048', 130);
      if (!mm.leaves.some(o => !o.dead && o !== n)) {
        mm.stage = 3; mm.invuln = false; mm.childMax = 0; mm.hp = mm.maxhp = 260; mm.shotT = 1; mm.t2 = 2; mm.t3 = 2; mm.pat = 0; mm.patT = 0; mm.fT = [0.8, 1.6];
        cancelBullets(); hazards = []; showBanner('THE MIND', 'STRIKE THE SEED', '#d6c8ff', 2.2);
      } else showToast('THE HUSK TEARS', '#a98bff');
    },
    draw() {} }));
}
// ---------- drawing ----------
function rtSpr(k, x, y, rot, sc) { ctx.save(); ctx.translate(x, y); ctx.scale(RT_K * (sc || 1), RT_K * (sc || 1)); spr(k, 0, 0, 1, rot || 0.0001); ctx.restore(); }
function rtGlow(k, x, y, rot, a) { if (!artOk(k)) return; ctx.save(); ctx.translate(x, y); ctx.scale(RT_K, RT_K); sprGlow(k, 0, 0, 1, rot || 0.0001, a); ctx.restore(); }
function drawRootV36(e) {
  if (!artOk('st_rt_seed')) { fallbackBlob(e.x, e.y, 50, '#5a32b0'); return true; }
  const st = e.stage, hot = st === 5 ? 1 : st === 3 ? 0.7 : st === 4 ? 0.45 : 0.3;
  const [cx, cy] = rtCrown(e), S = rtStalk(e);
  // the mind's light behind the seed
  ctx.globalCompositeOperation = 'lighter';
  if (PIX) pxGlow(e.x, e.y, 100 + 30 * hot + 8 * Math.sin(t * 2), 'rgba(200,70,110,' + (0.2 + 0.22 * hot).toFixed(2) + ')');
  ctx.globalCompositeOperation = 'source-over';
  // the stalk, behind the crown and the seed; cut, only a torn stub hangs from the crown
  if (artOk('st_rt_stalk')) {
    if (!e.cut) rtSpr('st_rt_stalk', S.mx, S.my, S.a - Math.PI / 2);
    else { rtSpr('st_rt_stalk', S.ax, S.ay + 6, Math.sin(t * 1.3) * 0.08); if (Math.random() < 0.1) spark(S.ax + rand(-8, 8), S.ay + 28, 1, '#ff8090', 40); }
  }
  // the crown across the top, its eyes in their sockets
  if (artOk('st_rt_crown')) {
    rtSpr('st_rt_crown', cx, cy, 0);
    const eyes = []; for (const o of e.eyes) if (!o.dead) eyes[o.k] = o;
    for (let k = 0; k < 4; k++) {
      const x = cx + RT_EYES[k][0], y = cy + RT_EYES[k][1], n = eyes[k];
      if (n || st < 4) {
        const open = n && n.peel > 0.5;
        rtSpr(open ? 'st_rt_eye_open' : 'st_rt_eye', x, y, 0, 1 + (open ? 0.06 * Math.sin(t * 9 + k) : 0));
        if (open) glowDot(x, y, 14 + Math.sin(t * 10 + k) * 2, 'rgba(255,70,90,0.5)');
        else if (st === 4) rtGlow('st_rt_eye_glow', x, y, 0, 0.3 + 0.2 * Math.sin(t * 4 + k));
      } else if (Math.random() < 0.04) spark(x, y + 4, 1, '#ff8090', 30);
    }
  }
  // the knot on the stalk, with its eye
  if (!e.cut && artOk('st_rt_knot')) {
    rtSpr('st_rt_knot', S.mx, S.my, S.a - Math.PI / 2);
    const n = e.eyes[4], open = n && !n.dead && n.peel > 0.5;
    if (!n || !n.dead) rtSpr(open ? 'st_rt_eye_open' : 'st_rt_eye', S.mx, S.my, 0, 0.8);
    if (open) glowDot(S.mx, S.my, 12, 'rgba(255,70,90,0.5)');
  }
  // the limbs, behind the seed: segments from the socket out, then the bulb
  const bulbs = []; for (const o of enemies) if (o.parent === e && o.type === 'rt_bulb' && !o.dead) bulbs[o.i] = o;
  for (let i = 0; i < 4; i++) {
    const P = rtLimb(e, i);
    const b = bulbs[i], segs = b || e.phase !== 'fight' ? RT_NSEG[i] : 2;
    for (let k = segs - 1; k >= 0; k--) rtSpr('st_rt_seg', P.pts[k][0], P.pts[k][1], P.angs[k]);
    if (b) {
      const open = (b.peel || 0) > 0.5;
      rtSpr(open ? 'st_rt_bulb_open' : 'st_rt_bulb', P.bx, P.by, P.ba - Math.PI / 2, 1 + 0.08 * (b.peel || 0));
      if (open) glowDot(P.bx, P.by, 20 + Math.sin(t * 10 + i) * 3, 'rgba(255,70,90,0.5)');
      else if (b.openT <= 0) rtGlow('st_rt_bulb_glow', P.bx, P.by, P.ba - Math.PI / 2, 0.25 + 0.2 * Math.sin(t * 4 + i));
    } else if (e.phase === 'fight') {
      const [x, y] = P.pts[2]; if (Math.random() < 0.06) spark(x, y, 1, '#ff8090', 40);
    }
  }
  // the seed and the mind
  rtSpr('st_rt_seed', e.x, e.y, 0, 1 + (st === 3 || st === 5 ? 0.02 * Math.sin(t * (st === 5 ? 12 : 5)) : 0));
  rtGlow('st_rt_seed_glow', e.x, e.y, 0, 0.4 + 0.3 * Math.sin(t * 3) + hot * 0.5);
  if (st >= 3) heartGlow(e.x, e.y + 6, 28 + 10 * hot + Math.sin(t * 8) * 4, (st === 4 ? 0.2 : 0.4) + 0.2 * hot);
  // the husk leaves, while any remain: shut over the mind, parting in pairs
  if (st <= 2) {
    for (let k = 0; k < 4; k++) {
      const n = e.leaves[k]; if (n && n.dead) continue;
      const a = RT_LEAF_A + k * Math.PI / 2, o = e.open[k], r = o * 21;
      const x = e.x + Math.cos(a) * r, y = e.y + 3 + Math.sin(a) * r * 1.1;
      rtSpr('st_rt_leaf', x, y, a + o * 0.35 * (k % 2 ? 1 : -1));
      if (o > 0.4) glowDot(e.x + Math.cos(a) * 28, e.y + Math.sin(a) * 31, 16 * o, 'rgba(255,70,90,0.55)');
    }
  }
  // shut away in phase 4, the leaves of light that close over the mind
  if (st === 4) { ctx.globalCompositeOperation = 'lighter'; glowDot(e.x, e.y + 6, 36 + Math.sin(t * 3) * 3, 'rgba(169,139,255,0.35)'); ctx.globalCompositeOperation = 'source-over'; }
  return true;
}

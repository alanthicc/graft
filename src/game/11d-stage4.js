// ---------- Stage 4: THE FIRST GRAFT ----------
// Inside the hive's heart. The vessel walls beat, and so does nearly everything in here: clots throb and fire
// on the beat, valves clamp shut on it, and antibodies hunt the grafts on your shell and eat them. At the
// centre waits the first ship the hive ever grafted, grown into something that copies you.
const BEAT = 60 / 132;
// true once per heartbeat for each thing that asks, so fire lands on the drum
function onBeat(e, every) {
  const b = Math.floor(t / BEAT);
  if (b === e.lastBeat) return false;
  e.lastBeat = b; e.beatN = (e.beatN || 0) + 1;
  return !every || e.beatN % every === 0;
}

// an antibody: small and quick. It picks a graft on your shell and dives for it; when it reaches it, it eats
// it and runs. Shoot it on the way in. With nothing on your shell to eat, it just harries you.
function antibody(x, o) {
  o = o || {};
  return spawn({ type: 'antibody', small: true, x, y: -12, hp: 2, score: 150, state: 'hunt', life: o.life || 7, spin: 0, shotT: 0.8 + (x / W) * 0.8, vx: 0, vy: 0, boxes: [[0, 0, 7]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 6;
      if (e.state === 'flee') {
        e.vy -= 400 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.y < -30 || e.x < -30 || e.x > W + 30) e.gone = true;
        return;
      }
      // pick a graft to eat, nearest the outside of the shell
      if (!e.tgt || !rings[e.tgt[0]][e.tgt[1]]) {
        e.tgt = null;
        for (let ri = 2; ri >= 0 && !e.tgt; ri--) { const opts = []; rings[ri].forEach((g, si) => { if (g) opts.push(si); }); if (opts.length) { let best = opts[0], bd = 1e9; for (const si of opts) { const [gx, gy] = graftPos(rings[ri][si]), d = Math.hypot(gx - e.x, gy - e.y); if (d < bd) { bd = d; best = si; } } e.tgt = [ri, best]; } }
      }
      let tx, ty;
      if (e.tgt && player.alive) { const g = rings[e.tgt[0]][e.tgt[1]]; [tx, ty] = graftPos(g); }
      else { tx = player.x + Math.sin(e.t * 1.7) * 70; ty = Math.min(player.y - 90, 360); }
      const a = Math.atan2(ty - e.y, tx - e.x), sp = e.t < 0.6 ? 90 : 150 + 30 * beatPulse;
      e.vx += (Math.cos(a) * sp - e.vx) * Math.min(1, dt * 3); e.vy += (Math.sin(a) * sp - e.vy) * Math.min(1, dt * 3);
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.tgt && Math.hypot(tx - e.x, ty - e.y) < 6) {
        breakGraft(e.tgt[0], e.tgt[1]); popup(e.x, e.y - 12, 'EATEN', '#ff8f8f');
        e.state = 'flee'; e.vy = -60; e.vx = (e.x < 180 ? -1 : 1) * 120; return;
      }
      if (!e.tgt) { e.shotT -= dt; if (e.shotT <= 0 && e.y > 20) { e.shotT = 1.8; eshot(e.x, e.y, aim(e.x, e.y), 120); } }
      if (e.t > e.life) { e.state = 'flee'; e.vy = -40; e.vx = (e.x < 180 ? -1 : 1) * 80; }
    }, draw: drawAntibody });
}
function antibodySwarm(n, side) {
  n = (n || 4) + heatExtra(n || 4);
  // they come in evenly spaced across their side, in order
  const lo = side === 'left' ? 24 : side === 'right' ? 236 : 36, hi = side === 'left' ? 124 : side === 'right' ? 336 : W - 36;
  for (let i = 0; i < n; i++) { const x = lo + (hi - lo) * (n > 1 ? ((i * 2) % n + (i * 2 >= n ? 0.5 : 0)) / n : 0.5); later(i * 0.3, () => antibody(x)); }
}
// a clot: a throbbing lump that drifts down and fires on the beat. Break it and it splits in two, and the
// halves split again.
const CLOT_HP = [3, 7, 16], CLOT_K = [0.5, 0.72, 1];
function clot(x, o) {
  o = o || {};
  const sz = o.sz ?? 2;
  return spawn({ type: 'clot', big: sz === 2, small: sz === 0, sz, x, y: o.y ?? -24, vx: o.vx || 0, vy: o.vy || (34 + (2 - sz) * 14), hp: CLOT_HP[sz], score: [80, 200, 500][sz], spin: 0, boxes: [[0, 0, 15 * CLOT_K[sz]]],
    update(e, dt) {
      e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.spin += dt * (0.6 + (2 - e.sz) * 0.5);
      e.vx *= Math.pow(0.4, dt); if (e.x < 16 || e.x > W - 16) e.vx = -e.vx;
      if (e.y > 20 && e.y < 460 && onBeat(e, e.sz === 2 ? 4 : e.sz === 1 ? 6 : 0)) {
        if (e.sz === 2) { e.alt = (e.alt || 0) + 1; if (e.alt % 2) polyRing(e.x, e.y, 5, 2, 70, e.spin); else ringX(e.x, e.y, 10, 70, e.spin); }
        else if (e.sz === 1) eshot(e.x, e.y, aim(e.x, e.y), 110);
      }
      if (e.y > H + 30) e.gone = true;
    },
    onDeath(e) {
      sfx.bloom && sfx.bloom();
      if (e.sz > 0) for (const s of [-1, 1]) clot(e.x + s * 6, { sz: e.sz - 1, y: e.y, vx: s * 70, vy: e.vy * 0.6 });
    },
    draw: drawClot });
}
// a valve: a muscle grown out of the vessel wall. It clamps inward on the beat, narrowing the way, and spits
// from its lip. Armoured; it scrolls with the wall. They come in mirrored pairs.
function valve(side, o) {
  o = o || {};
  return spawn({ type: 'valve', ground: true, armor: true, side, x: side < 0 ? 0 : W, y: o.y ?? -40, hp: o.hp || 30, score: 1500, clamp: 0, shotT: side < 0 ? 0.8 : 1.2, boxes: [[side * 34, 0, 16]],
    update(e, dt) {
      e.t += dt; e.y += scrollV * DEEP_K * dt;
      if (onBeat(e)) e.squeeze = 1;
      e.squeeze = Math.max(0, (e.squeeze || 0) - dt * 3);
      e.clamp = 0.75 + 0.25 * e.squeeze + 0.12 * Math.sin(e.t * 0.9);
      e.boxes[0][0] = e.side * 36 * e.clamp;
      e.shotT -= dt;
      if (e.shotT <= 0 && e.y > 30 && e.y < 470) { e.shotT = 2; const lx = e.x + e.side * 52 * e.clamp; rod(lx, e.y, aim(lx, e.y), 3, 110, 160, thornsOn()); }
      if (e.y > H + 50) e.gone = true;
    }, draw: drawValve });
}
function valvePair(o) { valve(-1, o); valve(1, o); }

// ---------- the First Graft: the last guardian ----------
// The hive's first graft was a ship like yours. It has been inside the heart ever since, and it has learned you.
// Phase 1, the mirror: it holds the place across the screen from you and fires your own twin streams back,
// so standing in the middle is death. Phase 2, the shell: it wraps itself in grafts of its own, and only your
// released grafts get through. Phase 3, the heart: the shell is gone and the heart inside fires on every beat.
const FG_PLATES = 6;   // the shell grafts the First Graft wraps round itself in phase 2
function fgPlatePos(c) { const m = c.parent, a = m.t * 0.9 + c.i * TAU / FG_PLATES, r = (62 + 4 * beatPulse) * BOSS_GROW; return { x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r * 0.8, a }; }

// ---------- Stage 4 timeline ----------
const TL4 = [
  [1.0, () => showBanner('STAGE 4', 'THE FIRST GRAFT', '#ff5a6e', 2.6)],
  [3.0, () => { clot(120); clot(240); }],
  // Dec 1 (Pat, one graft twist per stage): graft on the beat and the plate lands ripe
  [4.2, () => showBanner('HEARTBEAT', 'GRAFT ON THE BEAT AND THE PLATE LANDS RIPE', '#ff9a9a', 2.4)],
  [6.0, () => { later(0.6, () => showBanner('ANTIBODIES', 'THEY EAT YOUR GRAFTS. SHOOT THEM FIRST', '#ff8f8f', 2.6)); antibodySwarm(4); }],
  [10, () => { clot(100, { vy: 30 }); clot(260, { vy: 30 }); droneWave('left', 5); }],
  [13.5, () => { clot(180, { vy: 40 }); antibodySwarm(3, 'right'); }],
  // Dec 2 (Pat: flesh cliffs and the bile sea): the land gives Stage 4 ground enemies. Puckers sit in the mesa tops,
  // crawlers scuttle up the river banks; both pick their place from the map as it comes on screen
  [16.5, () => { pucker(); }],
  [17, () => { needlerSquad(3); clot(70); }],
  // Dec 2 (Pat: the opening got too chaotic once the ground joined in): the spokes get the air to themselves, and the
  // waves around them are thinned so there is one thing to read at a time
  [20.5, () => { lancer(180, { mode: 'spokes', n: 3, ty: 120, life: 5.6 }); }],
  // Dec 3 (Pat): the latching fluke is Stage 4's new threat (it was Stage 5's vine; the Root keeps its own)
  // Dec 3 playthrough: the spoke wheel was the hit in nearly every run, with flukes slowing you and a clot firing
  // while it turned, so the wheel now turns alone and the flukes come in once it has gone
  [24.5, () => { husk(180); }],
  [26.5, () => { showBanner('FLUKES', 'THEY LATCH ON AND SLOW YOU. RELEASE TO SHAKE THEM OFF', '#d8e070', 2.8); flukeDrift(4); clot(100); later(1.5, () => crawler()); }],
  [29.5, () => { droneWave('center', 5); antibodySwarm(3); }],
  [31, () => { laserBars(8, { col: '#ff5a6e' }); clot(180); later(2.4, () => laserBars(8, { col: '#ff5a6e' })); }],
  // v64 (Pat picked five crafted heart patterns): each one gets the screen to itself for a few beats
  [35, () => lubDubClot(180)],
  [46.5, () => { antibodySwarm(5); flukeDrift(5); }],   // Dec 4: flukes fill the dead beat before the Choir
  [47.5, () => { pucker(); pucker(); }],
  [50, () => startChoir()],
  [52, () => { clot(90); clot(270); }],
  // v46 (Pat): Stage 4 runs a minute longer, a deeper push into the heart before the old run-up to the boss
  [53.5, () => { crawler(); crawler(); }],
  [55.5, () => { antibodySwarm(5, 'left'); clot(240); }],
  // Dec 2 (Pat): a lone gold sweep to ride between the clots
  [57.5, () => { pucker(); }],
  [59, () => { lancer(180, { mode: 'sap', ty: 86, life: 7.8 }); clot(90, { vy: 30 }); clot(270, { vy: 30 }); }],
  [63, () => leafletPair()],
  // Dec 5 (Pat picked Valves): the vessel swallows you here, its walls beating with the heart (16g)
  [72.5, () => showBanner('THE VESSEL', 'THE WALLS BEAT WITH THE HEART. KEEP OFF THEM', '#ff9aae', 2.6)],
  [75.5, () => { needlerSquad(3); antibodySwarm(4); }],   // Dec 5: three, not five, inside the vessel
  [77.5, () => { pucker(); pucker(); }],
  // Dec 5: the vessel's own valves are the set piece now, so the seed gates (whose doors fell inside its walls) gave way
  [79.5, () => { clot(140); clot(220); husk(180); }],
  // Dec 3 playthrough: one turn of the wheel, not two, and the helix waits until it has stopped
  [84, () => { clot(120); clot(240); }],   // Dec 5: in from over the walls; the wheel would fill the vessel
  [86, () => { crawler(); crawler(); }],
  [89.5, () => helixPair({ amp: 96 })],   // Dec 5: swings inside the vessel
  // Dec 3 playthrough: the fan and the sweep fired together for nine seconds and caught you most runs; now the fan
  // fires once and leaves, and the closing pincer comes in after it, also once
  // Dec 4 (Pat: fill the thin stretches): the fan and the sweep gave way to the braided ropes
  [100.5, () => { braid(); antibodySwarm(3); }],
  [102.5, () => { crawler(); crawler(); pucker(); }],
  [107.5, () => { pucker(); pucker(); }],
  [109.5, () => { sower(180, { ty: 110 }); antibodySwarm(5); }],
  [114.5, () => capillaryClot(180)],
  [125.5, () => { clot(120); clot(240); droneWave('right', 6); }],
  [127, () => { antibodySwarm(6); needlerSquad(4); }],
  [127.5, () => { pucker(); pucker(); crawler(); }],
  [131, () => systole()],
  [135, () => { pucker(); pucker(); }],
  // Dec 2 playtest: the systole often ends early when its husks fall fast, which left the field empty before the heart wakes
  // Dec 4 (Pat: fill the thin stretches): the last stretch before the heart was the emptiest in the game
  [140.5, () => pulseTide(180)],
  [148, () => { antibodySwarm(8); husk(180); }],
  [153, () => { showBanner('WARNING', 'THE HEART IS AWAKE', '#ff5a6e', 2.8); sfx.alarm(); }],
  [156, () => startFirstGraft()],
];

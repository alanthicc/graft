// ---------- the gallery (Dec 3, Pat) ----------
// Every enemy, sentinel and guardian you have met, one at a time, alive: it flies in over its own stage's ground and
// does what it does, with nothing to hit it and nothing it can hit. Opened from the title (G, Circle / B, or the
// GALLERY box). A foe shows once you have met it in any game; the test build shows them all.
const GAL = [
  { st: 1, type: 'drone', name: 'DRONE', blurb: 'Comes in waves and fires short rods of darts.', make: () => { for (let i = 0; i < 5; i++) later(i * 0.4, () => drone(110 + i * 35, { amp: 30, vy: 90 })); } },
  { st: 1, type: 'sower', name: 'SOWER', blurb: 'Hangs high and sows streams of seeds to graze.', make: () => sower(180, {}) },
  { st: 1, type: 'needler', name: 'NEEDLER', blurb: 'Drops in as a squad and lines up its needles on you.', make: () => { for (let i = 0; i < 3; i++) needler(110 + i * 70, i * 0.2); } },
  { st: 1, type: 'bloom', name: 'BLOOM', blurb: 'A flower of the hive. It opens and throws rings.', make: () => { for (let i = 0; i < 4; i++) later(i * 0.8, () => bloom(110 + i * 47)); } },
  { st: 1, type: 'halberd', name: 'HALBERD FLEET', kind: 'SENTINEL', blurb: 'A gunship fleet the hive has taken over.', boss: () => startMidboss() },
  { st: 1, type: 'warship', name: 'HOLLOW DREADNOUGHT', kind: 'GUARDIAN', blurb: 'A warship that the lattice ate.', boss: () => startBoss() },
  { st: 2, type: 'lamprey', name: 'LAMPREY', blurb: 'A head trailing ribbed segments. Its tail bursts off as it weakens.', make: () => lamprey(180, {}) },
  { st: 2, type: 'mite', name: 'MITE', blurb: 'Tiny and quick. Each one spits a single seed.', make: () => { for (let i = 0; i < 4; i++) later(i * 0.5, () => mite(i % 2 ? 300 : 60, i % 2 ? 1 : -1, {})); } },
  { st: 2, type: 'nautilus', name: 'NAUTILUS', blurb: 'A coiled shell that turns and sprays its rim.', make: () => nautilus(180, {}) },
  { st: 2, type: 'leech', name: 'LEECH', blurb: 'Latches onto a ship, armours it and feeds. Kill the leech to bare its host.', make: () => leech(180, {}) },
  { st: 2, type: 'brood', name: 'BROODLINE', kind: 'SENTINEL', blurb: 'A crawler of carriages. Open them all and the head comes for you.', boss: () => startBroodline() },
  { st: 2, type: 'matriarch', name: 'HIVE MATRIARCH', kind: 'GUARDIAN', blurb: 'Mother of the swarm, waiting in orbit.', boss: () => startMatriarch() },
  { st: 3, type: 'lancer', name: 'LENS', blurb: 'Fires lasers: fans, scissors, wheels and traces.', make: () => lancer(180, { mode: 'fan', ty: 120 }) },
  { st: 3, type: 'moth', name: 'MOTH', blurb: 'Glides in on its sails, hangs in the light and throws sun petals.', make: () => moth(180, { ty: 130 }) },
  { st: 3, type: 'mine', name: 'SPORE MINE', blurb: 'Drifts down turning. Shot or left too long, it bursts into a ring.', make: () => { for (let i = 0; i < 3; i++) later(i * 0.6, () => mine(100 + i * 80, {})); } },
  { st: 3, type: 'weaver', name: 'WEAVERS', blurb: 'Two craft spinning a burning thread. Kill either one to cut it.', make: () => weaverPair('spin', 180, {}) },
  { st: 3, type: 'tank', name: 'TANK', blurb: 'Drives the ground in straight lines and lobs climbing shells.', make: () => tank(180, {}) },
  { st: 3, type: 'loom', name: 'THE LOOM', kind: 'SENTINEL', blurb: 'Spins threads of light and lays seeds in its wake.', boss: () => startLoom() },
  { st: 3, type: 'helio', name: 'THE HELIOSTAT', kind: 'GUARDIAN', blurb: 'It catches the sun and throws it.', boss: () => startHeliostat() },
  { st: 4, type: 'antibody', name: 'ANTIBODY', blurb: 'Picks a graft on your shell, dives for it, eats it and runs.', make: () => { for (let i = 0; i < 3; i++) later(i * 0.5, () => antibody(120 + i * 60, {})); } },
  { st: 4, type: 'clot', name: 'CLOT', blurb: 'Throbs and fires on the beat. Break it and it splits, then splits again.', make: () => clot(180, {}) },
  { st: 4, type: 'valve', name: 'VALVE', blurb: 'A muscle in the vessel wall. It clamps in on the beat and spits.', make: () => { valve(-1, {}); valve(1, {}); } },
  { st: 4, type: 'pucker', name: 'PUCKER', blurb: 'A mouth in the flesh cliffs that opens to fire.', make: () => { galGround('mesa'); pucker({}); } },
  { st: 4, type: 'crawler', name: 'CRAWLER', blurb: 'Climbs the river bank against the current.', make: () => { galGround('river'); crawler({ noSub: true }); } },
  { st: 4, type: 'choir', name: 'THE CHOIR', kind: 'SENTINEL', blurb: 'Twenty-one voices, one throat.', boss: () => startChoir() },
  { st: 4, type: 'firstgraft', name: 'THE FIRST GRAFT', kind: 'GUARDIAN', blurb: 'The first ship the hive ever grafted.', boss: () => startFirstGraft() },
  { st: 5, type: 'prism', name: 'PRISM', blurb: 'Hangs turning and throws polygons that grow as they fly.', make: () => prism(180, { ty: 130 }) },
  { st: 5, type: 'shard', name: 'SHARD', blurb: 'Drops in on a slant and splits into a star of seeds.', make: () => { for (let i = 0; i < 3; i++) later(i * 0.5, () => shard(90 + i * 90, {})); } },
  { st: 5, type: 'seer', name: 'SEER', blurb: 'An eye of the mind. It opens and sings in shapes.', make: () => seer(180, {}) },
  { st: 5, type: 'tesseract', name: 'THE TESSERACT', kind: 'SENTINEL', blurb: 'A cube that turns through itself.', boss: () => startTesseract() },
  { st: 5, type: 'root', name: 'THE ROOT', kind: 'GUARDIAN', blurb: 'The seed the hive grew its mind from.', boss: () => startRoot() },
];
// what you have met, kept in the browser
let galSeen = null;
function galSeenSet() { if (!galSeen) { try { galSeen = new Set(JSON.parse(store('graft.seen') || '[]')); } catch (e) { galSeen = new Set(); } } return galSeen; }
function galMeet(type) {
  if (state !== 'play' || attract) return;
  const s = galSeenSet(); if (s.has(type)) return;
  s.add(type); try { store('graft.seen', JSON.stringify([...s])); } catch (e) {}
}
const galOpen = (g) => TEST_BUILD || galSeenSet().has(g.type);
const gal = { i: 0, t: 0, idle: 0, live: false };
function openGallery() {
  clearField(); parts = []; state = 'gallery'; stateT = 0; gal.i = Math.max(0, GAL.findIndex(galOpen)); galStart(); tone(720, 0.05, 'triangle', 0.05);
}
function closeGallery() { clearField(); parts = []; state = 'title'; stateT = 0; beginStage(1); bgT = 0; tone(520, 0.05, 'triangle', 0.05); }
function galMove(d) { gal.i = (gal.i + d + GAL.length) % GAL.length; galStart(); tone(640, 0.04, 'triangle', 0.04); }
// a foe that lives in the ground: move the map so its kind of ground is just coming onto the screen
function galGround(kind) {
  if (typeof S4MAP === 'undefined') return;
  let m = null;
  if (kind === 'river') { const R = s4Rivers() || []; for (const r of R) for (let i = 0; i < r.end && m === null; i++) { const a = r.p[i], b = r.p[i + 1]; if (Math.min(a[0], b[0]) > 60 && Math.max(a[0], b[0]) < W - 60 && a[1] > 1200) m = (a[1] + b[1]) / 2 - H - 16; } }
  else { const L = (S4MAP.spots || {})[kind] || []; for (const [x, mm] of L) if (m === null && mm > 1200 && x > 60 && x < W - 60) m = mm - H - 60; }
  if (m !== null) { S4.d = m; S4.lastBg = stageT; S4_USED.clear(); }
}
// put the foe on the field over its own stage
function galStart() {
  const g = GAL[gal.i];
  clearField(); parts = []; beginStage(g.st); bgT = g.boss ? 120 : 30; skyMood = g.boss ? 1 : 0;
  Object.assign(player, { x: 180, y: 540, alive: false, respawn: 1e9, inv: 99, enter: 0 });
  gal.t = 0; gal.idle = 0; gal.live = galOpen(g);
  if (!gal.live) return;
  try { if (g.boss) g.boss(); else g.make(); } catch (e) { gal.live = false; }
}
function galleryTick(dt) {
  for (let i = waves.length - 1; i >= 0; i--) if ((waves[i].t += dt) >= waves[i].life) waves.splice(i, 1);
  scrollV += (200 - scrollV) * Math.min(1, dt * 1.6); scroll += scrollV * dt; bgT += dt; s4Tick(dt);
  shake = Math.max(0, shake - dt * 1.5); flash = Math.max(0, flash - dt);
  banner = null; toast = null;
  for (let i = 0; i < 3; i++) ringRot[i] += RING_SPIN[i] * dt;
  for (let i = delayed.length - 1; i >= 0; i--) { delayed[i].t -= dt; if (delayed[i].t <= 0) { const fn = delayed[i].fn; delayed.splice(i, 1); fn(); } }
  const g = GAL[gal.i];
  for (const e of enemies) {
    e.update(e, dt); if (e.flashT > 0) e.flashT -= dt; kickDecay(e, dt);
    // a small foe stays in view: once it is in, it is held between the top and the middle of the screen
    // Dec 3 (Pat): blooms are left to open on their own; held in view they burst every frame and spun into a smear
    if (!g.boss && !e.part && !e.boss && !e.ground && e.type !== 'bloom') {
      if (e.y > 150) e.galIn = true;
      if (e.galIn) e.y = clamp(e.y, 130, 300);
      e.x = clamp(e.x, 30, W - 30); e.gone = false;
    }
  }
  updateEnemyBullets(dt); updateParts(dt); updateWrecks(dt); updateSacBurst(dt); updateHazards(dt); updateCine(dt); updateFlesh(dt);
  updateHeartbeat(dt); updateVines(dt); updateScorch(dt);
  enemies = enemies.filter(e => !e.dead && !e.gone);
  flashSafety(dt);
  gal.t += dt;
  // when it has gone (or a fight has run its course), it comes round again
  if (gal.live && ((!enemies.length && !delayed.length && (gal.idle += dt) > 1.2) || gal.t > (g.boss ? 75 : 14))) galStart();
}
function drawGallery() {
  const g = GAL[gal.i], open = galOpen(g);
  plate(24, 14, W - 48, 34, { c: 6, vein: true, node: W / 2 });
  steelText('GALLERY', W / 2, 38, 18);
  const n = GAL.filter(galOpen).length;
  txt(n + ' / ' + GAL.length + ' MET', W - 36, 36, 7, UI.mute, 'right', FM, 500);
  drawStar(38, 33, 4, true); txt(String(starCount()), 46, 36, 7, UI.soft, 'left', FM, 500);
  // Dec 4: a guardian's lore card, opened every 5 stars
  const lc = g.kind === 'GUARDIAN' && LORE.find(l => l.type === g.type);
  if (lc) {
    plate(24, 452, W - 48, 62, { c: 6, vein: true, node: W / 2 });
    if (open && loreOpen(g.type)) lc.lines.forEach((s, i) => txt(s, W / 2, 472 + i * 13, 7.5, '#d8c8f0', 'center', FM, 500));
    else { drawStar(W / 2 - 46, 480, 4, false); txt('LORE  ·  ' + lc.at + ' STARS TO OPEN', W / 2 - 38, 483, 8, UI.mute, 'left', FM, 500); }
  }
  plate(24, 520, W - 48, 92, { c: 8, vein: true, node: W / 2 });
  chevron(40, 556, -1, UI.red); chevron(W - 40, 556, 1, UI.red);
  txt('STAGE ' + g.st + (g.kind ? '  ·  ' + g.kind : ''), W / 2, 540, 8, g.kind === 'GUARDIAN' ? UI.amber : g.kind ? '#9fd8ff' : UI.sub, 'center', FM, 500);
  txt(open ? g.name : '? ? ?', W / 2, 562, 14, open ? UI.txt : UI.mute, 'center', FD, 600);
  txt(open ? g.blurb : 'Not met yet.', W / 2, 580, 7, UI.soft, 'center', FM, 500);
  txt(padMode ? (padPS ? 'LEFT/RIGHT: BROWSE   CIRCLE: BACK' : 'LEFT/RIGHT: BROWSE   B: BACK') : touchMode ? 'Tap the sides to browse, the middle to go back' : 'LEFT/RIGHT: BROWSE   ESC: BACK', W / 2, 600, 7, UI.mute, 'center', FM, 500);
}
function galleryKey(e) {
  e.preventDefault(); if (e.repeat) return;
  const act = KEYMAP[e.code];
  if (act === 'left' || act === 'up') galMove(-1);
  else if (act === 'right' || act === 'down') galMove(1);
  else if (e.code === 'Escape' || e.code === 'KeyG' || e.code === 'Enter' || e.code === 'Backspace' || isPauseKey(e.code)) closeGallery();
}
function galleryTap(gx) { if (gx < W / 3) galMove(-1); else if (gx > W * 2 / 3) galMove(1); else closeGallery(); }

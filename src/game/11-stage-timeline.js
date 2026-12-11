// ---------- stage timeline ----------
// Waves overlap and come quickly, with three short breathers: before the thorns, before the Pollen Gate and
// before the hive ship descends.
const TL1 = [
  [1.0, () => showBanner('STAGE 1', 'FIRST LIGHT', '#e6f2ea', 2.6)],
  [2.6, () => showToast('BRUSH PAST PINK SEEDS TO GRAFT THEM', '#ff8fbf')],
  [2.8, () => droneWave('left', 6, { fan: 1 })],
  [4.6, () => droneWave('right', 6, { fan: 1 })],
  [6.4, () => { droneWave('center', 6, { fan: 1 }); bloom(80); bloom(280); }],
  [9, () => { sower(180); droneWave('left', 4, { fan: 1 }); }],
  [11, () => showToast(touchMode ? 'HOLD RELEASE TO FIRE YOUR WHOLE SHELL' : 'HOLD X TO FIRE YOUR WHOLE SHELL', '#ffb347')],
  [13, () => { droneWave('right', 5, { fan: 1 }); bloomLine(3, { drift: 56, step: 0.32 }); }],
  [16, () => sowerHelix(108, { lane: 1 })],
  [19, () => droneWave('center', 6, { fan: 1 })],
  [21.5, () => { bloomLine(6, { drift: 56, step: 0.32 }); droneWave('left', 4, { fan: 1 }); }],
  [24.5, () => { droneWave('left', 4, { fan: 1 }); droneWave('right', 4, { fan: 1 }); }],
  [27, () => { sower(180, { ty: 120 }); droneWave('center', 5, { fan: 1 }); }],
  [29.5, () => { supplyPod(96); supplyPod(264, { core: true }); }],   // Dec 7 destructibles: the right-hand pod always hides a graft core
  [32, () => { thornsFlag = true; showBanner('THORNS', 'RED SHOTS CRACK YOUR SHELL', '#ff5d6c', 2.6); }],
  [34, () => { needler(80, 0, { fan: 1, volley: 3 }); needler(280, 0.3, { fan: 1, volley: 3 }); droneWave('center', 4, { fan: 1 }); }],
  [37, () => { sower(180); needler(60, 0.5, { fan: 1 }); needler(300, 0.8, { fan: 1 }); }],
  [40.5, () => { droneWave('right', 6, { fan: 1 }); needler(120, 0.4, { fan: 1 }); needler(240, 0.7, { fan: 1 }); }],
  [41.5, () => briarWheel(180)],   // Dec 4 (Pat: fill the thin stretches): the thorns' first real test
  [44, () => { bloomLine(3, { drift: 56, step: 0.32 }); supplyPod(250); }],   // Pat: the Halberd's flak-pod preview is cut for now
  [48, () => needlerSquad(5, { fan: 1 })],
  [50.5, () => { bloomLine(5, { drift: 56, step: 0.32 }); needler(180, 0.6, { fan: 1 }); droneWave('left', 4, { fan: 1 }); }],
  [54, () => { droneWave('left', 5, { fan: 1 }); droneWave('right', 5, { fan: 1 }); needlerSquad(3, { fan: 1 }); }],
  [60, () => startMidboss()],
  [62, () => { needler(70, 0, { fan: 1 }); needler(290, 0.3, { fan: 1 }); bloomLine(4, { drift: 56, step: 0.32 }); }],   // v43 (Pat): no ground enemies above the clouds
  [65, () => { needler(80, 0, { fan: 1 }); needler(280, 0.3, { fan: 1 }); sower(180, { mode: 'rose' }); }],   // Dec 1: roses with thorn tips
  [68.5, () => { needlerSquad(3, { fan: 1 }); droneWave('left', 5, { fan: 1 }); droneWave('right', 4, { fan: 1 }); }],
  [70.5, () => dncShadowPass()],   // Dec 8: the Dreadnought's shadow sweeps by once, far below the cloud tops
  [72, () => { bloomLine(5, { drift: 56, step: 0.32 }); needlerSquad(4, { fan: 1 }); }],
  [75.5, () => { needler(70, 0, { fan: 1 }); needler(290, 0.3, { fan: 1 }); sower(180, { ty: 110 }); }],
  [79, () => { needlerSquad(5, { fan: 1 }); droneWave('center', 6, { fan: 1 }); }],
  [82.5, () => { sowerHelix(108, { lane: 1 }); bloomLine(4, { drift: 56, step: 0.32 }); }],
  [86, () => { droneWave('left', 5, { fan: 1 }); droneWave('right', 5, { fan: 1 }); needlerSquad(4, { fan: 1 }); }],
  [87.5, () => vault(262, { ty: 220 })],   // the quiet run-in to the hive ship: build plates, then spend them on the vault
  [89, () => { sower(180, { mode: 'rose' }); bloomLine(4, { drift: 56, step: 0.32 }); }],
  [97, () => startBoss()],
];
let TIMELINE = TL1;

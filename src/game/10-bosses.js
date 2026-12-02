// ---------- bosses ----------


// ---------- mid-boss escorts (v36) ----------
// The mid-bosses no longer fight alone: while one is in the fight, a light stream of the stage's small fodder keeps
// coming in from the top, one small group every few seconds and never more than a handful alive at once. The
// end-of-stage bosses get no escort stream (their own brood, like the Matriarch's leeches and mites, stays).
const MIDBOSS_TYPES = new Set(['gate', 'halberd', 'spindle', 'brood', 'loom', 'choir', 'tesseract']);
const ESCORTS = [
  null,
  [() => droneWave('left', 3), () => { needler(70, 0); needler(290, 0.3); }, () => droneWave('right', 3), () => droneWave('center', 4)],
  [() => miteSwarm('left', 5), () => droneWave('right', 3), () => miteSwarm('right', 5), () => leech(Math.random() < 0.5 ? 50 : 310)],
  [() => droneWave('left', 3), () => { mine(80); mine(280); }, () => droneWave('right', 3), () => moth(Math.random() < 0.5 ? 60 : 300, { ty: 240, life: 5 })],
  [() => antibodySwarm(2, 'left'), () => droneWave('right', 3), () => antibodySwarm(2, 'right'), () => clot(Math.random() < 0.5 ? 70 : 290, { sz: 1 })],
  [() => shardRain(4, 'left'), () => droneWave('right', 3), () => shardRain(4, 'right'), () => prism(Math.random() < 0.5 ? 60 : 300, { ty: 240, life: 5 })],
];
let escortT = 3, escortI = 0;
function escortTick(dt) {
  const b = bossRef;
  if (!b || b.dead || b.dying || b.gone || !MIDBOSS_TYPES.has(b.type) || b.phase === 'enter' || b.phase === 'leave') { escortT = 3; return; }
  escortT -= dt;
  if (escortT > 0) return;
  escortT = 4.8;
  let live = 0; for (const o of enemies) if (!o.dead && !o.boss && !o.part) live++;
  if (live >= 6) { escortT = 1.5; return; }
  const list = ESCORTS[stageN] || ESCORTS[1];
  list[escortI++ % list.length]();
}

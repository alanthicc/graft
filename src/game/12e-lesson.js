// ---------- how to play ----------
// The first time you play, Maro talks you through the ship in a small panel at the top while Stage 1 runs: fly,
// graft seeds by brushing past them, release them, and keep away from red thorns. Each tip waits until you have done
// it (or until enough time has gone by), then the next one comes up. It can be turned back on in the options.
let lessonOn = store('graft.lesson') !== '1', lesson = null;
const relName = () => padMode ? (padPS ? 'CROSS' : 'A') : touchMode ? 'RELEASE' : keyName(BIND.release[0]);
const LESSON = [
  { say: () => padMode ? 'Fly with the stick. Only the white core at your center can be hit.' : touchMode ? 'Drag anywhere to fly. Only the white core at your center can be hit.' : 'Fly with the arrows or WASD. Only the white core at your center can be hit.',
    done: (l) => l.moved > 90, min: 3, max: 9 },
  { say: () => 'Brush past pink seeds. They stick to your ship as grafts, and grafts are armor.', done: (l) => stats.grafts - l.g0 >= 6, min: 3, max: 30 },
  { say: () => bioLook ? 'The more grafts you let go at once, the more each one is worth.' : 'Grafts ripen from green to amber. Ripe ones are worth much more.', done: () => false, min: 4.5, max: 4.5 },   // Dec 10 (Pat): green to amber, not pink — the beads on the plates go green fresh to amber ripe; pink was the old orb look
  { say: () => 'Tap ' + relName() + ' to fire your outer ring of grafts as a seed burst.', done: (l) => stats.releases > l.r1, min: 2.5, max: 25 },
  { say: () => 'Hold ' + relName() + ' to fire the whole shell. Twelve seeds or more builds your chain.', done: (l) => stats.releases > l.r1, min: 3, max: 18 },
  { say: () => 'Red thorns crack grafts. Dodge them. Good luck, Wren.', done: () => false, min: 4.5, max: 4.5 },
];
function startLesson() {
  if (!lessonOn || practice || stageN !== 1) return;
  lesson = { i: 0, t: 0, moved: 0, px: player.x, py: player.y, g0: stats.grafts, r0: stats.releases, r1: stats.releases, out: 0 };
}
function updateLesson(dt) {
  const l = lesson; if (!l || state !== 'play') return;
  if (launch || player.enter > 0) { l.px = player.x; l.py = player.y; return; }
  l.t += dt; l.moved += Math.hypot(player.x - l.px, player.y - l.py); l.px = player.x; l.py = player.y;
  const s = LESSON[l.i];
  if (l.t >= s.max || (l.t >= s.min && s.done(l))) {
    l.i++; l.t = 0; l.g0 = stats.grafts; l.r1 = stats.releases; tone(880, 0.05, 'triangle', 0.04);
    if (l.i >= LESSON.length) { lesson = null; lessonOn = false; store('graft.lesson', '1'); }
  }
}

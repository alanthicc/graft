// Seeds and thorns preview (Dec 1): the crafted Stage 1 patterns with their thorns placed by the pattern's own
// geometry, so the pink seeds you graft sit in a lane you can read and the red thorns frame it.
// V is set by the runner: galaxy | keyhole | braid | rose
storyOn = false; lessonOn = false; lesson = null; startStage = 1; startKind = 'stage'; startGame(); holdTimeline = true; player.enter = 0; player.y = 560; player.x = PX;
thornsFlag = true;
for (let i = 0; i < 40; i++) update(1 / 60);
enemies.length = 0; eBullets.length = 0;
for (let k = 0; k < 11; k++) addGraft(player.x + Math.cos(k) * 30, player.y + Math.sin(k) * 30);
const run = (s) => { for (let i = 0; i < s * 60; i++) { update(1 / 60); player.inv = 9; player.x = PX; player.y = 560; for (const o of enemies) o.hp = 999; } };
// 1. galaxy: each arm gets a thorn spine on its leading edge; the seeds trail behind it, so you graft by following
//    a spine round, never cutting across one
galaxy = function (x, y, e) {
  e.gn = (e.gn || 0) + 1;
  const off = e.gn * 0.41, dir = e.gn % 2 ? 1 : -1, o = { av: 1.05 * dir, avT: 2.4 };
  for (let k = 0; k < 5; k++) {
    const a = off + k * TAU / 5;
    for (let j = 0; j < 8; j++) eshotX(x, y, a, 46 + j * 13, Object.assign({ look: 0 }, o));
    for (let j = 0; j < 4; j++) eshotX(x, y, a + 0.2 * dir, 78 + j * 18, Object.assign({}, o), true);
    eshotX(x, y, a, 160, Object.assign({ look: 9, r: 6, sk: 0.84, tint: 'fr' }, o));
  }
};
// 2. keyhole: the bloom bursts into two rings, an outer ring of thorns that opens one gap toward you and an inner
//    ring of seeds that grows slower behind it, so you slip through the keyhole to graft the heart
hoop = function (x, y, n, drift, ex) {
  const g = aim(x, y), m = 16, exT = 44, exS = 20;
  for (let i = 0; i < m; i++) { const a = g + (i + 0.5) * TAU / m; if (Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.42) continue; const vx = Math.cos(a) * exT, vy = Math.sin(a) * exT + drift; eshotX(x + Math.cos(a) * 8, y + Math.sin(a) * 8, Math.atan2(vy, vx), Math.hypot(vx, vy), null, true); }
  for (let i = 0; i < 10; i++) { const a = g + i * TAU / 10, vx = Math.cos(a) * exS, vy = Math.sin(a) * exS + drift; eshotX(x + Math.cos(a) * 5, y + Math.sin(a) * 5, Math.atan2(vy, vx), Math.hypot(vx, vy), { look: 0 }); }
};
// 3. braid: both sowers throw both colours. Where the two streams swing in and cross, the shots are thorns, so the
//    braid is tied with red knots down the middle; the pink loops swing out to either side for you to graft
function braidSower(x, ph) {
  const s = sower(x, { mode: 'helix', ph, ty: 108 });
  s.update = function (e, dt) {
    e.t += dt; if (e.t < 8) e.y += (e.ty - e.y) * Math.min(1, dt * 2);
    e.shotT -= dt;
    while (e.shotT <= 0 && e.t > 0.8 && e.t < 8) {
      e.shotT += 0.07; e.alt++;
      const sw = Math.sin(e.t * 2.6 + e.ph), a = Math.PI / 2 + sw * 0.55, inward = (e.x < 180 ? -1 : 1) * sw > 0.62;
      eshotX(e.x, e.y + 8, a, 118, inward ? null : { look: 0 }, inward);
    }
  };
}
// 4. rose: a six-petal rose of seeds whose petal tips are thorns; you graft the body of a petal and turn away
//    before its tip, while the next rose turns half a petal
function roseST(x, y, k, count, spd, rot) {
  for (let i = 0; i < count; i++) {
    const a = rot + i * TAU / count, r = 0.35 + 0.65 * Math.abs(Math.cos(k * (a - rot) / 2)), tip = r > 0.86;
    eshotX(x, y, a, spd * r, tip ? null : { look: 0 }, tip);
  }
}
if (V === 'galaxy') { const s = sower(180, { ty: 120 }); run(3.6); }
if (V === 'keyhole') { bloom(110).popY = 150; bloom(250).popY = 150; run(2.2); bloom(180).popY = 110; run(2.6); }
if (V === 'braid') { braidSower(140, 0); braidSower(220, Math.PI); run(3.8); }
if (V === 'rose') { const s = sower(180, { ty: 120 }); s.update = function (e, dt) { e.t += dt; e.y += (e.ty - e.y) * Math.min(1, dt * 2); e.shotT -= dt; if (e.shotT <= 0 && e.t > 0.8) { e.shotT = 1.5; e.alt++; roseST(e.x, e.y, 6, 72, 105, e.alt * TAU / 12); } }; run(3.5); }
console.error(V, 'seeds', eBullets.filter(b => !b.thorn).length, 'thorns', eBullets.filter(b => b.thorn).length, 'grafts', graftCount());
flash = 0; banner = null; toast = null; render();

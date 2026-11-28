// ---------- damage ----------
function damage(e, d, mult) {
  if (e.invuln || e.dead || cineLocked(e)) return false;
  e.hp -= d; e.flashT = 0.07;
  if (e.hp <= 0) { if (e.onZero && e.onZero(e)) return true; kill(e, mult || 1); }
  else sfx.hit(e.x);
  return true;
}
// steel hulls come apart: armour plates spin away from the blast, glowing hot at first, then cool and fade
function shatter(e) {
  if (!artOk('st_plate0') || parts.length > 1100) return;
  const n = e.boss ? 22 : e.big ? 12 : e.small ? 4 : 7, sc = e.boss ? 1.4 : e.big ? 1.15 : e.small ? 0.7 : 0.9;
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(60, 200) * (e.boss ? 1.3 : 1), life = rand(0.7, 1.2);
    parts.push({ kind: 'plate', key: 'st_plate' + (i % 5), x: e.x + Math.cos(a) * rand(2, 10), y: e.y + Math.sin(a) * rand(2, 10), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 20,
      rot: rand(0, TAU), vr: rand(-9, 9), size: sc * rand(0.75, 1.15), life, max: life, burn: Math.random() < 0.4 });
  }
}
function kill(e, mult) {
  e.dead = true;
  mult = (mult || 1) * pointBlank(e);
  heatAdd(e.boss ? 0.05 : e.big ? 0.012 : 0.004);
  if (e.score) {
    const pts = Math.round(e.score * mult * chainMult());
    addScore(pts);
    if (mult > 1 || e.score >= 500) popup(e.x, e.y - 10, String(pts), mult > 1 ? '#ffd79a' : '#e6f2ea');
  }
  if (!e.boss) explode(e.x, e.y, e.big ? 1.7 : (e.small ? 0.6 : 1));
  shatter(e);
  dropBuds(e);
  if (e.big && !e.boss) impact('big');
  if (e.boss) impact('blast', 1.2);
  if (e.onDeath) e.onDeath(e);
}


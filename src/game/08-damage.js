// ---------- damage ----------
function damage(e, d, mult) {
  if (e.invuln || e.dead) return false;
  e.hp -= d; e.flashT = 0.05;
  if (e.hp <= 0) { if (e.onZero && e.onZero(e)) return true; kill(e, mult || 1); }
  else sfx.hit();
  return true;
}
function kill(e, mult) {
  e.dead = true;
  if (e.score) {
    const pts = Math.round(e.score * mult * chainMult());
    addScore(pts);
    if (mult > 1 || e.score >= 500) popup(e.x, e.y - 12, String(pts), mult > 1 ? '#ffd79a' : '#e6f2ea');
  }
  if (!e.boss) explode(e.x, e.y, e.big ? 1.7 : (e.small ? 0.6 : 1));
  if (e.big && !e.boss) impact('big');
  if (e.boss) impact('blast', 1.2);
  if (e.onDeath) e.onDeath(e);
}


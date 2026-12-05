// ---------- the Pike's Focus shot (Dec 4, Pat) ----------
// Pat liked the spear's gold spiral but it spun too fast to see, so it is now a slow two-strand helix (drawn in
// 19-draw-shots.js), and every sixth spear is charged: a wider coil and a brighter core, a flash at the nose and a gold
// ring of power that rides up the stream slower than the spears and widens as it fades. Looks only; the damage is the
// spear's own.
const PK_CHARGE = 6, PK_RING = 0.6, PK_RISE = 420, PK_FLASH = 0.18;
const pkRings = [];
let pkFlash = 0;
// a spear left the nose at (x, y): is it charged? (counted on the player's volleys)
function pkSpear(p, x, y) {
  if (p.vol % PK_CHARGE) return false;
  pkRings.push({ x, y: y + 6, t: 0 }); pkFlash = PK_FLASH; return true;
}
function pkUpdate(dt) {
  pkFlash = Math.max(0, pkFlash - dt);
  for (let i = pkRings.length - 1; i >= 0; i--) { const r = pkRings[i]; r.t += dt; r.y -= PK_RISE * dt; if (r.t >= PK_RING || r.y < -20) pkRings.splice(i, 1); }
}
// drawn with the shots (lighter): the rings, and the flash at the nose while the player is in the fight
function pkDraw() {
  if (!pkRings.length && !pkFlash) return;
  const a0 = ctx.globalAlpha;
  for (const r of pkRings) {
    const u = r.t / PK_RING, a = (1 - u) * (1 - u), rx = 4 + u * 9, ry = 1.4 + u * 2.4, n = 28;
    if (shotFx()) glow(r.x, r.y, rx + 3, 'rgba(255,200,90,' + (0.35 * a).toFixed(2) + ')');
    for (let i = 0; i < n; i++) {
      const an = i / n * TAU, front = Math.sin(an) > 0, x = r.x + Math.cos(an) * rx, y = r.y + Math.sin(an) * ry;
      ctx.globalAlpha = a0 * a * (front ? 1 : 0.6); ctx.fillStyle = front ? '#fff1c2' : '#e0a33a'; pxLine(x, y - 0.4, x, y + 0.4, 0.9);
    }
  }
  ctx.globalAlpha = a0;
  if (pkFlash > 0 && player.alive && SHIP === PIKE) { const f = pkFlash / PK_FLASH; glow(player.x, player.y - 26, 5 + f * 6, 'rgba(255,214,120,' + (0.25 + 0.5 * f).toFixed(2) + ')'); }
}

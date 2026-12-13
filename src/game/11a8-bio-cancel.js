// ---------- bio Stage 2: cancelled bullets turn into gold score shards (Dec 13, Claude's free hand on the bio test) ----------
// The arcade payoff for breaking a boss phase: every bullet wiped by the full white flash (the only time bullets clear)
// becomes a small gold shard. The shards hang for a beat where the bullets were, then all stream into the ship and
// pay out as they land, worth more at a higher chain. Gold is the pickup colour, so they read as things you collect.
// Other stages keep the old cancel (10 points a bullet and a spark).
const BIO_SHARD_PTS = 50;
let bioShardTick = 0, bioShardN = 0, bioShardSum = 0, bioShardLeft = 0;
function bioCancelToShards() {
  const n = eBullets.length; if (!n) return;
  const v = Math.round(BIO_SHARD_PTS * chainMult());
  bioShardN = 0; bioShardSum = 0; bioShardLeft = n + parts.filter(q => q.kind === 'goldbit').length;
  eBullets.forEach((b, i) => {
    const a = rand(0, TAU), s = rand(20, 70);
    parts.push({ kind: 'goldbit', x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 25, life: 6, max: 6, t: 0,
      hov: 0.45 + Math.min(0.5, i * 0.004) + rand(0, 0.12), size: 4.4, color: '#ffe48a', v });
  });
  popup(player.x, player.y - 70, n + ' CANCELLED  x' + chainMult().toFixed(1), '#ffe48a', 12);
}
function bioShardUpdate(q, dt) {
  q.t += dt;
  if (q.t < q.hov) { q.vx *= 1 - dt * 5; q.vy *= 1 - dt * 5; return; }
  const dx = player.x - q.x, dy = player.y - 4 - q.y, d = Math.hypot(dx, dy) || 1, acc = 1500 + 2600 * Math.min(1, (q.t - q.hov) * 2);
  q.vx += dx / d * acc * dt; q.vy += dy / d * acc * dt; q.vx *= 1 - dt * 4; q.vy *= 1 - dt * 4;
  if (d < 12 || q.life < 0.1) {
    q.life = 0; addScore(q.v); bioStat('gold'); bioStat('goldPts', q.v); bioShardN++; bioShardSum += q.v; bioShardLeft = Math.max(0, bioShardLeft - 1);
    if (bioShardTick <= 0) { bioShardTick = 0.035; sv('triangle', midi(84 + Math.min(24, bioShardN >> 2)), 0, 0.05, 0.022); }
    if (bioShardLeft === 0 && bioShardSum) { popup(player.x, player.y - 48, 'GOLD +' + bioShardSum, '#ffd27a', 14); bioShardSum = 0; }
  }
}
function bioShardDraw(q, dotFn) {   // a 2-step gold chip with a white glint while it streams in
  ctx.globalAlpha = 1; ctx.fillStyle = '#7a4a12'; dotFn(q.x, q.y, q.size * 0.75 + 1); ctx.fillStyle = q.t < q.hov ? '#e8b24c' : q.color; dotFn(q.x, q.y, q.size * 0.75);
  if (q.t >= q.hov) { ctx.fillStyle = '#fff6dc'; dotFn(q.x, q.y, q.size * 0.4); }
}
// Dec 13 (Pat: "Whatever you recommend"): in the bio stage a lost ship clears the screen the moment it explodes,
// under a full white flash, the way dense bullet games do. No gold and no score: dying never pays.
function bioDeathClear() {
  let k = 0;
  for (const b of eBullets) if ((k++ & 1) === 0) parts.push({ x: b.x, y: b.y, vx: rand(-15, 15), vy: rand(-30, 10), life: 0.35, max: 0.35, size: 2.2, kind: 'spark', color: '#f3e6e8' });
  eBullets.length = 0;
  flash = Math.max(flash, FLASH_WASH + 0.04);
}

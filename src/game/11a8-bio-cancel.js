// ---------- bio Stage 2: cancelled bullets turn into gold coins (Dec 13, Claude's free hand on the bio test) ----------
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
  bioSfx.cancel(n);
  popup(player.x, player.y - 70, n + ' CANCELLED  x' + chainMult().toFixed(1), '#ffe48a', 12);
}
function bioShardUpdate(q, dt) {
  q.t += dt;
  if (q.t < q.hov) { q.vx *= 1 - dt * 5; q.vy *= 1 - dt * 5; return; }
  const dx = player.x - q.x, dy = player.y - 4 - q.y, d = Math.hypot(dx, dy) || 1, acc = 1500 + 2600 * Math.min(1, (q.t - q.hov) * 2);
  q.vx += dx / d * acc * dt; q.vy += dy / d * acc * dt; q.vx *= 1 - dt * 4; q.vy *= 1 - dt * 4;
  if (d < 12 || q.life < 0.1) {
    q.life = 0; addScore(q.v); bioStat('gold'); bioStat('goldPts', q.v); bioShardN++; bioShardSum += paidPts(q.v); bioShardLeft = Math.max(0, bioShardLeft - 1);   // Dec 15: the GOLD sum is what the coins actually paid
    if (bioShardTick <= 0) { bioShardTick = 0.035; bioSfx.coin(bioShardN); }
    if (bioShardLeft === 0 && bioShardSum) { popup(player.x, player.y - 48, 'GOLD +' + bioShardSum, '#ffd27a', 14); bioShardSum = 0; }
  }
}
// Dec 13 (Pat: "Instead of little gold pixels can we make them actual little coins"): each chip is a 7 x 7 pixel
// coin that spins edge-on and back (face, three-quarter, half, edge), drawn pixel by pixel on the art grid, light from
// the top left with a stamped dark centre. It spins slowly while it hangs in the air and fast as it streams in.
const BIO_COIN = [
  ['..ooo..', '.ollgo.', 'olggggo', 'olgddgo', 'olggddo', '.oggdo.', '..ooo..'],
  ['.ooo.', 'ollgo', 'olggo', 'olgdo', 'oggdo', 'ogddo', '.ooo.'],
  ['.o.', 'olo', 'olo', 'ogo', 'ogo', 'odo', '.o.'],
  ['o', 'l', 'g', 'g', 'g', 'd', 'o'],
];
const BIO_COIN_SEQ = [0, 1, 2, 3, 2, 1], BIO_COIN_COL = { o: '#5a3208', d: '#b8761e', g: '#e8b24c', l: '#ffe48a', w: '#fff6dc' };
function bioShardDraw(q, dotFn) {
  const fast = q.t >= q.hov, ph = (q.ph === undefined ? (q.ph = Math.random() * 6) : q.ph) + q.t * (fast ? 16 : 7);
  const fr = BIO_COIN[BIO_COIN_SEQ[(ph | 0) % 6]], w = fr[0].length, x0 = Math.round(q.x) - (w >> 1), y0 = Math.round(q.y) - 3;
  ctx.globalAlpha = 1;
  for (const c of 'oldg') {
    ctx.fillStyle = BIO_COIN_COL[c];
    for (let r = 0; r < 7; r++) { const row = fr[r]; for (let i = 0; i < w; i++) if (row[i] === c) dotFn(x0 + i + 0.5, y0 + r + 0.5, 0.5); }
  }
  if (fast && fr === BIO_COIN[0]) { ctx.fillStyle = BIO_COIN_COL.w; dotFn(x0 + 2.5, y0 + 1.5, 0.5); }   // a glint on the face as it streams in
}
// Dec 13 (Pat: "Whatever you recommend"): in the bio stage a lost ship clears the screen the moment it explodes,
// under a full white flash, the way dense bullet games do. No gold and no score: dying never pays.
function bioDeathClear() {
  let k = 0;
  for (const b of eBullets) if ((k++ & 1) === 0) parts.push({ x: b.x, y: b.y, vx: rand(-15, 15), vy: rand(-30, 10), life: 0.35, max: 0.35, size: 2.2, kind: 'spark', color: '#f3e6e8' });
  eBullets.length = 0;
  flash = Math.max(flash, 0.62);   // Dec 13 (Pat didn't notice it): a full white (0.8) held a moment, then fading over ~0.6 s
}

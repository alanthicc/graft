// ---------- v35: Bloom grafts ----------
// Five grazed seeds grafted inside half a second make the shell bloom: six extra plates burst out around the ship,
// with a gold ring, a flash and a swelling chord. Only grafts from grazes count (not plates won back from a boss
// or a rival), and the bonus plates don't count toward the next bloom.
const BLOOM_N = 5, BLOOM_WIN = 0.5, BLOOM_GIFT = 6;
let bloomClk = 0, bloomT = [], blooming = false;
function bloomReset() { bloomT = []; blooming = false; }
function updateBloom(dt) { bloomClk += dt; }
function bloomNote() {
  if (blooming) return;
  bloomT.push(bloomClk); bloomT = bloomT.filter(t => bloomClk - t < BLOOM_WIN);
  if (bloomT.length >= BLOOM_N) { bloomT = []; shellBloom(); }
}
function shellBloom() {
  if (!player || player.dead) return;
  blooming = true;
  let n = 0;
  const a0 = Math.random() * TAU;
  for (let i = 0; i < BLOOM_GIFT; i++) { const a = a0 + i / BLOOM_GIFT * TAU; if (addGraft(player.x + Math.cos(a) * 30, player.y + Math.sin(a) * 30)) n++; }
  blooming = false;
  if (!n) return;
  stats.grafts += n; stats.blooms = (stats.blooms || 0) + 1;
  addScore(600 * n * chainMult()); // Dec 4 scoring pass: 100 -> 600 a plate
  parts.push({ x: player.x, y: player.y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: 78, kind: 'wave' });
  flash = Math.max(flash, 0.1); shake = Math.max(shake, 0.15);
  spark(player.x, player.y, 26, '#ffd79a', 230); spark(player.x, player.y, 12, '#ff9a90', 160);
  popup(player.x, player.y - 46, 'BLOOM +' + n, '#ffd79a');
  sfx.shellBloom(player.x);
  if (graftCount() === 36) fullGraftEvent();
}

// ---------- v40: buzzing at full graft ----------
// Pat: "there should be something for continuing to buzz bullets after a full graft. Points at the very least"
// Once all 36 plates are on, a graze can't graft any more, so it buzzes instead: 25 points, 25 more for each
// buzz in a row up to 250, with a gold tick that climbs in pitch. The streak drops after BUZZ_GAP seconds without
// one. Every buzz also banks its points into the next release, so riding the bullets at full makes cashing in
// worth more (the hold preview and the release popup both count the bank).
// Dec 4 scoring pass: 60 a buzz, up to 600, so riding the bullets at full graft pays
const BUZZ_GAP = 1.5, BUZZ_STEP = 60, BUZZ_CAP = 600;
let buzzN = 0, buzzT = 0, buzzBank = 0, buzzFlare = 0;
function buzzReset() { buzzN = 0; buzzT = 0; buzzBank = 0; buzzFlare = 0; }
function buzzGraze(b) {
  buzzN++; buzzT = BUZZ_GAP; buzzFlare = 1; goalBuzz();
  const v = Math.min(BUZZ_CAP, BUZZ_STEP * buzzN);
  bumpStreak(); addScore(v * chainMult() * streakMult()); buzzBank += v;
  spark(b.x, b.y, 3, '#ffd27a', 70);
  // Dec 2 (Pat): at full graft the ship drinks the bullet too, as a graft would: it's gone, and a gold glint
  // streaks into the core
  b.life = 0; parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.16, max: 0.16, size: 3.2, kind: 'sip', color: '#ffe3a0' });
  if (gate('buzzPop', 110)) popup(player.x + rand(-10, 10), player.y - 30, '+' + paidPts(v * chainMult() * streakMult()), '#ffd27a'); // Dec 16: paid figure incl. chain/streak/heat
  if (gate('buzz', 35)) tone(1100 + Math.min(buzzN, 24) * 45, 0.05, 'triangle', 0.035);
}
function updateBuzz(dt) {
  if (buzzT > 0) { buzzT -= dt; if (buzzT <= 0) buzzN = 0; }
  buzzFlare = Math.max(0, buzzFlare - dt * 5);
}
// the buzz count, under the ship while a streak runs
function drawBuzz() {
  const p = player; if (buzzN < 2 || !p.alive || state !== 'play') return;
  ctx.globalAlpha = Math.min(1, buzzT / 0.4);
  txtPix('BUZZ x' + buzzN, p.x, p.y + 54 * shellK, 8, '#ffd27a', 'center');
  ctx.globalAlpha = 1;
}

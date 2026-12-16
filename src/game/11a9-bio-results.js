// ---------- bio Stage 2: the stage clear tally (Dec 13, Pat: "Yes" to a results screen that pays a good run off) ----------
// Bio test only. The stage keeps the shared grade (grafted, best chain, ships lost out of 100), but its bonus rows
// are sized for this stage's scoring (a clean bot run scores about 3 million), and every number rolls up as its row
// lands. Gold and squadrons were already paid during the stage, so their rows are a tally; the boss times, ships left
// and no-miss are paid here.
const BIO_PAR_OSS = 48, BIO_PAR_CROWN = 125,   // Dec 14 reshuffle (Ossuary par about 20% over the bot time, as before): the Ossuary is the mid-boss (60% health), the Spire Crown the end boss
      BIO_SEC_PTS = 5000, BIO_SHIP_PTS = 100000, BIO_NOMISS = 300000;
function bioRes() { return bioLook && stageN === 2; }
function bioStat(k, v) { if (stageStats) stageStats[k] = (stageStats[k] || 0) + (v === undefined ? 1 : v); }
function bioClearBonus() {
  const s = stageStats;
  s.shipPts = lives * BIO_SHIP_PTS; s.noMiss = s.lost === 0 ? BIO_NOMISS : 0;
  s.ossBonus = s.ossDown ? Math.max(0, Math.round(BIO_PAR_OSS - (s.ossT || 0))) * BIO_SEC_PTS : 0;
  s.crownBonus = (s.bossT || 0) > 0 ? Math.max(0, Math.round(BIO_PAR_CROWN - s.bossT)) * BIO_SEC_PTS : 0;
  bonus = s.shipPts + s.noMiss; s.bossBonus = s.ossBonus + s.crownBonus;
  addScore(bonus, true); addScore(s.bossBonus, true);
}
function bioResultRows() {
  const s = stageStats || { g: 0, chain: 0, lost: 0, rel: 0, pts: [0, 0, 0], score: 0 };
  const wt = s.ossDown ? fmtClock(s.ossT || 0) : '--';
  return [
    ['GRAFTED', s.g, s.pts[0] + '/35', 1], ['BEST CHAIN', s.chain, s.pts[1] + '/30', 1], ['SHIPS LOST', s.lost, s.pts[2] + '/35', 1],
    ['BIGGEST RELEASE', s.rel, ''],
    ['GOLD', s.gold || 0, String(s.goldPts || 0), 1, 'already paid'],
    ['SQUADRONS WIPED', (s.formK || 0) + ' / ' + (s.formN || 0), String(s.formPts || 0), 1, 'already paid'],
    ['BOSS TIMES', wt + '  ·  ' + fmtClock(s.bossT || 0), '+' + s.bossBonus, 0, '', 1],
    ['SHIPS LEFT', (s.noMiss ? 'NO MISS  ·  ' : '') + lives + ' x 100K', '+' + (bonus || 0), 0, '', 1],
    ['STAGE SCORE', pad(Math.max(0, score - s.score), 8), ''], ['TOTAL', pad(score, 8), score >= hiscore && score > 0 ? 'BEST' : ''],
  ];
}
// a plain number (or a +number) rolls up from zero as its row lands, keeping its zero padding
function bioRoll(v, k) {
  const m = /^(\+?)(\d+)$/.exec(String(v));
  if (!m || k >= 1) return String(v);
  const n = Math.round(+m[2] * (1 - Math.pow(1 - k, 3)));
  return m[1] + String(n).padStart(m[2].length, '0').slice(-Math.max(m[2].length, String(n).length));
}

// ---------- helpers ----------
function addScore(n) {
  score += Math.round(n * MODE.scoreK);
  while (score >= nextExtra) { nextExtra = nextExtra < 400000 ? 400000 : nextExtra + 400000; lives++; sfx.oneup(); showToast('EXTRA SHIP', '#b8ffcf'); }
}
function showBanner(text, sub, color, dur) { voiceFor(text); banner = { text, sub: sub || '', t: 0, dur: dur || 2.6, color: color || '#e6f2ea' }; }
function showToast(text, color) { voiceFor(text); toast = { text, t: 0, color: color || '#ffd79a' }; }
function later(s, fn) { delayed.push({ t: s, fn }); }
function spawn(e) { e.t = e.t || 0; e.flashT = 0; e.dead = false; e.gone = false; e.maxhp = e.maxhp || e.hp; enemies.push(e); return e; }
function eshot(x, y, a, spd, thorn, r) {
  spd *= MODE.bspd * heatSpd();
  if (Math.random() < 0.25) parts.push({ x, y, vx: 0, vy: 0, life: 0.12, max: 0.12, size: thorn ? 7 : 5, kind: 'muzzle', color: thorn ? '#ff5d6c' : '#ff9cc8' });
  eBullets.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: r || (thorn ? 3.2 : 4), thorn: !!thorn, life: 12, grazed: false, scored: false });
  if (thorn) sfx.thorn();
}
const aim = (x, y) => Math.atan2(player.y - y, player.x - x);
function spark(x, y, n, color, v) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(0.3, 1) * (v || 120); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.15, 0.4), max: 0.4, size: rand(1.5, 2.8), kind: 'spark', color }); }
}
function explode(x, y, s, hue) {
  s = s || 1;
  if (s >= 1.2) wave(x, y, Math.min(1.5, s * 0.4), 0.35 + s * 0.08);
  const n = Math.min(36, Math.round(14 * s));
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(40, 240) * s;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.25, 0.7), max: 0.7, size: rand(1.5, 3.2) * Math.sqrt(s), kind: 'spark', color: hue || ['#d8ff9a', '#ffcf7a', '#7fe0b0', '#ff9cc8'][Math.floor(Math.random() * 4)] });
  }
  for (let i = 0; i < Math.round(4 * s); i++) { const a = rand(0, TAU), v = rand(10, 60) * s; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 30, life: rand(0.5, 1), max: 1, size: rand(5, 12) * s, kind: 'smoke' }); }
  parts.push({ x, y, vx: 0, vy: 0, life: 0.35, max: 0.35, size: 24 * s, kind: 'ring' });
  for (let i = 0; i < Math.round(5 * s); i++) { const a = rand(0, TAU), v = rand(30, 110) * s; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.5, 0.9), max: 0.9, size: rand(2, 4) * Math.sqrt(s), kind: 'goo' }); }
  if (parts.length > 700) parts.splice(0, parts.length - 700);
  sfx.boom(s > 1.6);
  impact(s > 1.6 ? 'blast' : 'kill', s > 1.6 ? Math.min(1.3, s / 2) : Math.min(1.2, s));
}
function popup(x, y, txt, color) { parts.push({ x: clamp(x, 40, W - 40), y, vx: 0, vy: -32, life: 1, max: 1, kind: 'text', txt, color: color || '#e6f2ea' }); }
function bigBlast(x, y, spread, count) {
  for (let i = 0; i < count; i++) later(i * 0.1, () => explode(x + rand(-spread, spread), y + rand(-spread, spread), rand(1.2, 2)));
  later(count * 0.1, () => { explode(x, y, 3); sfx.bossDeath(); impact('boss'); });
}
function cancelBullets() {
  let n = 0;
  for (const b of eBullets) { n++; parts.push({ x: b.x, y: b.y, vx: rand(-20, 20), vy: -50, life: 0.6, max: 0.6, size: 3, kind: 'spark', color: '#ffe48a' }); }
  if (n) { addScore(n * 10); popup(180, 300, 'BULLETS CANCELLED +' + n * 10, '#ffe48a'); }
  eBullets.length = 0;
}


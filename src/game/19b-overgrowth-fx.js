// ---------- the overgrowth burst ----------
// Filling all 36 slots and letting the whole shell go is the game's biggest moment, so it gets its own effect:
// the screen bleaches gold, three shockwaves roll out one after another and a storm of seed petals blows to the edges.
let ogFx = null;
const OG_LIFE = 2.2;
function overgrowthFx(x, y) {
  const petals = [];
  for (let i = 0; i < 64; i++) petals.push({ a: i / 64 * TAU + rand(-0.05, 0.05), v: rand(0.65, 1.15), s: rand(2.4, 4.6), spin: rand(-8, 8), hue: i % 4 });
  ogFx = { x, y, t: 0, petals };
  flash = Math.max(flash, 0.45); hitStop = 0.2; shake = Math.max(shake, 0.75);   // Dec 10 (Pat): the flash was 0.75 and blinded the screen — 0.45 still makes it the biggest flash in the game (boss death is 0.35), but the full-white hold drops from 0.35s to 0.05s
  wave(x, y, 2.2, 0.9);
  later(0.14, () => { wave(x, y, 1.6, 0.8); shake = Math.max(shake, 0.5); });
  later(0.32, () => { wave(x, y, 1.2, 0.7); });
  for (let i = 0; i < 70; i++) { const a = rand(0, TAU), s = rand(120, 520); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.5, 1.1), max: 1.1, size: rand(1.6, 3.4), kind: 'spark', color: ['#fff6c8', '#ffd76a', '#ffb347', '#b8ffcf'][i % 4] }); }
}
function updateOvergrowthFx(dt) { if (ogFx && (ogFx.t += dt) >= OG_LIFE) ogFx = null; }
const ogDisc = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const OG_HUE = ['#fff2b0', '#ffcf5a', '#ffb347', '#c8ffb0'];
function drawOvergrowthFx() {
  const f = ogFx; if (!f) return;
  const t = f.t, k = t / OG_LIFE, ease = 1 - Math.pow(1 - Math.min(1, t / 0.9), 3);
  ctx.save();
  // golden wash over the whole field, strongest at the start, with a slow pulse — Dec 10 (Pat): peak 0.35, not 0.5, so the wash tints the screen gold without adding to the white-out
  ctx.globalAlpha = Math.max(0, 0.35 * (1 - k) * (0.8 + 0.2 * Math.sin(t * 18)));
  ctx.fillStyle = '#ffb347'; ctx.fillRect(-20 - PAN, -20, W + 40 + 2 * PAN, H + 40);
  ctx.globalCompositeOperation = 'lighter';
  // a hot core flare and two bright rings chasing the shockwaves
  const cf = Math.max(0, 1 - t / 0.5);
  if (cf > 0) { ctx.globalAlpha = cf; ctx.fillStyle = '#fffbe8'; ogDisc(f.x, f.y, 30 + 90 * (1 - cf)); }
  for (let j = 0; j < 2; j++) {
    const tj = t - j * 0.14; if (tj <= 0 || tj > 1) continue;
    const r = 20 + 520 * (1 - Math.pow(1 - tj, 2.4)), a = (1 - tj);
    ctx.globalAlpha = a * 0.85; ctx.strokeStyle = j ? '#b8ffcf' : '#ffd76a'; ctx.lineWidth = 3 + 10 * a;
    ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  // a storm of seed petals blown out to the edges, tumbling as they go
  const pa = Math.max(0, 1 - Math.max(0, t - 0.9) / 1.1);
  for (const p of f.petals) {
    const r = 14 + 560 * ease * p.v, x = f.x + Math.cos(p.a) * r, y = f.y + Math.sin(p.a) * r + 40 * k * k;
    if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
    ctx.globalAlpha = pa; ctx.fillStyle = OG_HUE[p.hue];
    ctx.save(); ctx.translate(x, y); ctx.rotate(p.a + t * p.spin); ctx.beginPath(); ctx.ellipse(0, 0, p.s * 1.7, p.s * 0.75, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

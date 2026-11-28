// ---------- the overgrowth burst ----------
// Filling all 36 slots and letting the whole shell go is the game's biggest moment, so it gets its own effect:
// the screen bleaches gold, god-rays fan out from the ship, three shockwaves roll out one after another, a storm
// of seed petals blows to the screen edges, and golden vines grow in from every edge and wither away.
let ogFx = null;
const OG_LIFE = 2.2;
function overgrowthFx(x, y) {
  const petals = [], vines = [];
  for (let i = 0; i < 64; i++) petals.push({ a: i / 64 * TAU + rand(-0.05, 0.05), v: rand(0.65, 1.15), s: rand(2.4, 4.6), spin: rand(-8, 8), hue: i % 4 });
  for (let i = 0; i < 14; i++) {
    // each vine starts on a screen edge and reaches toward the ship with a curl
    const e = i % 4, u = rand(0.08, 0.92);
    const sx = e === 0 ? u * W : e === 1 ? W + 6 : e === 2 ? u * W : -6, sy = e === 0 ? -6 : e === 1 ? u * H : e === 2 ? H + 6 : u * H;
    vines.push({ sx, sy, curl: rand(-1, 1) * 90, reach: rand(0.45, 0.75), w: rand(1.6, 3.2), d: rand(0, 0.18) });
  }
  ogFx = { x, y, t: 0, petals, vines };
  flash = Math.max(flash, 0.75); hitStop = 0.2; shake = Math.max(shake, 0.75);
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
  // golden wash over the whole field, strongest at the start, with a slow pulse
  ctx.globalAlpha = Math.max(0, 0.42 * (1 - k) * (0.8 + 0.2 * Math.sin(t * 18)));
  ctx.fillStyle = '#ffb347'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalCompositeOperation = 'lighter';
  // god-rays: long thin wedges turning slowly around the ship
  const rays = 16, ra = Math.max(0, 1 - t / 1.3);
  if (ra > 0) {
    for (let i = 0; i < rays; i++) {
      const a = i / rays * TAU + t * 0.6, w = 0.07 + 0.03 * Math.sin(i * 2.3), L = 760;
      ctx.globalAlpha = ra * (i % 2 ? 0.22 : 0.36); ctx.fillStyle = i % 3 ? '#ffd76a' : '#fff6dc';
      ctx.beginPath(); ctx.moveTo(f.x, f.y);
      ctx.lineTo(f.x + Math.cos(a - w) * L, f.y + Math.sin(a - w) * L); ctx.lineTo(f.x + Math.cos(a + w) * L, f.y + Math.sin(a + w) * L);
      ctx.closePath(); ctx.fill();
    }
  }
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
  // golden vines growing in from the screen edges, then withering
  const grow = Math.min(1, t / 0.7), wither = Math.max(0, (t - 1.2) / 1.0);
  for (const v of f.vines) {
    const g = Math.min(1, Math.max(0, (t - v.d) / 0.7)); if (g <= 0) continue;
    const ex = v.sx + (f.x - v.sx) * v.reach, ey = v.sy + (f.y - v.sy) * v.reach;
    const mx = (v.sx + ex) / 2 + v.curl * Math.sign(ey - v.sy || 1), my = (v.sy + ey) / 2 - v.curl * Math.sign(ex - v.sx || 1);
    const n = 18, upto = Math.ceil(n * g * grow + 0.0001);
    ctx.globalAlpha = Math.max(0, 0.9 * (1 - wither)); ctx.strokeStyle = '#ffcf5a'; ctx.lineCap = 'round';
    let px = v.sx, py = v.sy;
    for (let i = 1; i <= Math.min(n, upto); i++) {
      const u = i / n, x = (1 - u) * (1 - u) * v.sx + 2 * u * (1 - u) * mx + u * u * ex, y = (1 - u) * (1 - u) * v.sy + 2 * u * (1 - u) * my + u * u * ey;
      ctx.lineWidth = v.w * (1.4 - u); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      if (i % 4 === 0) { ctx.fillStyle = '#c8ffb0'; ogDisc(x + Math.sin(i + v.curl) * 4, y + Math.cos(i) * 4, 1.6 + v.w * 0.5); }
      px = x; py = y;
    }
  }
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

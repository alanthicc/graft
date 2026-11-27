// ---------- background: the living vault ----------
// A seed bank that has grown into its own hull: flesh walls with ribs and glowing veins, seed pods, drifting spores
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
const SPORES = Array.from({ length: 46 }, (_, i) => ({ x: rand(0, W), y: rand(0, H), s: rand(0.6, 2.2), d: rand(0.2, 1), ph: rand(0, TAU), hue: Math.random() < 0.7 ? 0 : 1 }));
const RUSH = Array.from({ length: 22 }, () => ({ x: rand(30, W - 30), y: rand(0, H), k: rand(1.6, 2.8), a: rand(0.05, 0.16) }));
const ROOTS = Array.from({ length: 7 }, (_, i) => ({ side: i % 2, y: i * 260 + rand(0, 120), len: rand(50, 120), bend: rand(-40, 40) }));
function wallX(side, wy) {
  const k = side ? 2.1 : 0;
  return 26 + 12 * Math.sin(wy * 0.011 + k) + 7 * Math.sin(wy * 0.027 + 1.3 + k) + 3.5 * Math.sin(wy * 0.071 + k * 2);
}
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#020a09'); g.addColorStop(0.55, '#04140f'); g.addColorStop(1, '#081d16');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // deep membrane: a slow scrolling cell lattice
  const cy0 = (scroll * 0.12) % 52;
  ctx.strokeStyle = 'rgba(120,220,170,0.045)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let row = -1; row < H / 26 + 2; row++) {
    const yy = row * 26 + cy0 - 52, off = (row & 1) ? 15 : 0;
    for (let x = -30 + off; x < W + 30; x += 30) { ctx.moveTo(x - 8.5, yy); ctx.lineTo(x - 4.3, yy - 7.4); ctx.lineTo(x + 4.3, yy - 7.4); ctx.lineTo(x + 8.5, yy); }
  }
  ctx.stroke();
  // bioluminescent haze
  for (let i = 0; i < 3; i++) {
    const ny = ((i * 260 + scroll * 0.08) % (H + 300)) - 150, nx = [90, 270, 180][i];
    const ng = ctx.createRadialGradient(nx, ny, 10, nx, ny, 170);
    ng.addColorStop(0, ['rgba(40,160,110,0.14)', 'rgba(30,110,120,0.12)', 'rgba(150,60,110,0.08)'][i]); ng.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ng; ctx.fillRect(nx - 170, ny - 170, 340, 340);
  }
  // drifting spores
  ctx.globalCompositeOperation = 'lighter';
  for (const s of SPORES) {
    const y = (s.y + scroll * (0.3 + s.d * 0.9)) % (H + 10) - 5, x = s.x + Math.sin(t * 0.7 + s.ph) * 6 * s.d;
    ctx.fillStyle = s.hue ? 'rgba(255,170,210,' + (0.18 + 0.2 * s.d).toFixed(2) + ')' : 'rgba(170,255,210,' + (0.15 + 0.25 * s.d).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(x, y, s.s, 0, TAU); ctx.fill();
  }
  // rush streaks: thin fluid lines that stretch with speed
  const sl = clamp((scrollV - 60) / 140, 0, 2.5);
  if (sl > 0.05) {
    ctx.lineWidth = 1; ctx.beginPath();
    for (const r of RUSH) { const y = (r.y + scroll * r.k) % (H + 60) - 30; ctx.moveTo(r.x, y); ctx.lineTo(r.x, y - 10 - 26 * sl * r.k); }
    ctx.strokeStyle = 'rgba(150,255,210,' + (0.1 * Math.min(1.6, sl)).toFixed(3) + ')'; ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  // hanging roots between the walls
  for (const r of ROOTS) {
    const y = ((r.y + scroll * 1.15) % 1820) - 120, x0 = r.side ? W - 30 : 30;
    if (y < -150 || y > H + 20) continue;
    ctx.strokeStyle = 'rgba(70,90,70,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo(x0 + (r.side ? -1 : 1) * r.len * 0.6, y + r.bend, x0 + (r.side ? -1 : 1) * r.len, y + 40 + Math.sin(t + r.y) * 4); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(120,255,190,0.18)'; ctx.stroke();
  }
  // flesh walls
  for (const side of [0, 1]) {
    const pts = [];
    for (let y = -16; y <= H + 16; y += 8) { const wx = wallX(side, y - scroll); pts.push([side ? W - wx : wx, y, wx]); }
    const wg = ctx.createLinearGradient(side ? W : 0, 0, side ? W - 46 : 46, 0);
    wg.addColorStop(0, '#0d1c16'); wg.addColorStop(0.6, '#1b2e25'); wg.addColorStop(1, '#2b3d31');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(side ? W : 0, -16);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.lineTo(side ? W : 0, H + 16); ctx.closePath(); ctx.fill();
    // ribs
    ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 2; ctx.beginPath();
    const r0 = ((scroll % 34) + 34) % 34;
    for (let y = r0 - 34; y < H + 34; y += 34) { const wx = wallX(side, y - scroll); const ex = side ? W - wx : wx; ctx.moveTo(side ? W : 0, y - 6); ctx.quadraticCurveTo((side ? W : 0) + (ex - (side ? W : 0)) * 0.6, y + 5, ex, y); }
    ctx.stroke();
    // membrane edge
    ctx.strokeStyle = 'rgba(214,230,200,0.22)'; ctx.lineWidth = 1.5; ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    // glowing veins
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.45 + 0.3 * Math.sin(t * 2.2 + side);
    ctx.strokeStyle = 'rgba(90,255,190,' + (0.16 * pulse + 0.08).toFixed(3) + ')'; ctx.lineWidth = 1.2; ctx.beginPath();
    pts.forEach((p, i) => { const vx = side ? W - p[2] * 0.55 : p[2] * 0.55; const wob = Math.sin((p[1] - scroll) * 0.05 + side) * 3; i ? ctx.lineTo(vx + wob, p[1]) : ctx.moveTo(vx + wob, p[1]); });
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    // seed pods in the wall
    const pod0 = ((scroll % 150) + 150) % 150;
    for (let y = pod0 - 150; y < H + 150; y += 150) {
      const wy = y - scroll, id = Math.floor(-wy / 150) * 2 + side;
      if (hash(id + 7) < 0.45) continue;
      const wx = wallX(side, wy), px = side ? W - wx * 0.5 : wx * 0.5;
      ctx.fillStyle = '#0a1410'; ctx.beginPath(); ctx.ellipse(px, y, 6, 10, 0, 0, TAU); ctx.fill();
      const on = 0.5 + 0.5 * Math.sin(t * 2 + id);
      const pg = ctx.createRadialGradient(px, y, 0, px, y, 9);
      pg.addColorStop(0, 'rgba(255,200,110,' + (0.5 + 0.4 * on).toFixed(2) + ')'); pg.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(px, y, 4, 7, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(214,230,200,0.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(px, y, 6, 10, 0, 0, TAU); ctx.stroke();
    }
  }
}


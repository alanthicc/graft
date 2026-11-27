// ---------- drawing: ship, core and shell ----------
let FL = false;
const fc = (c) => FL ? '#ffffff' : c;
function drawShip(x, y, s) {
  ctx.save(); ctx.translate(x, y); if (s) ctx.scale(s, s);
  // bioluminescent thrust sac
  ctx.globalCompositeOperation = 'lighter';
  const fl = 8 + Math.sin(t * 30) * 2 + Math.random() * 2;
  const eg = ctx.createRadialGradient(0, 12, 0, 0, 13, fl);
  eg.addColorStop(0, 'rgba(170,255,215,0.95)'); eg.addColorStop(0.5, 'rgba(60,220,160,0.5)'); eg.addColorStop(1, 'rgba(40,160,120,0)');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(0, 13 + fl * 0.3, 4, fl, 0, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  // membrane wings with vein ribs, flexing
  const flex = 1 + Math.sin(t * 6) * 0.06;
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.scale(sd, 1);
    ctx.fillStyle = 'rgba(80,190,150,0.35)';
    ctx.beginPath(); ctx.moveTo(3, -3); ctx.quadraticCurveTo(15 * flex, -2, 15 * flex, 9); ctx.quadraticCurveTo(9, 7, 3, 9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(190,255,220,0.55)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(3, -1); ctx.lineTo(14 * flex, 7); ctx.moveTo(3, 3); ctx.lineTo(10 * flex, 8); ctx.moveTo(3, -2); ctx.quadraticCurveTo(15 * flex, -2, 15 * flex, 9); ctx.stroke();
    ctx.fillStyle = '#ffcf7a'; ctx.beginPath(); ctx.arc(14.5 * flex, 8.5, 1.3, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // chitin carapace in three plates
  const hg = ctx.createLinearGradient(-6, 0, 6, 0);
  hg.addColorStop(0, '#7f9688'); hg.addColorStop(0.45, '#f1ead6'); hg.addColorStop(1, '#748a7e');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.ellipse(0, -8, 3.6, 7, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 1, 5.4, 6, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 8.5, 4, 4, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,32,0.7)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-3.4, -3); ctx.quadraticCurveTo(0, -1.5, 3.4, -3); ctx.moveTo(-3.6, 5.5); ctx.quadraticCurveTo(0, 7, 3.6, 5.5); ctx.stroke();
  // front prongs
  ctx.fillStyle = '#d8d0b8';
  ctx.beginPath(); ctx.moveTo(-2, -13); ctx.lineTo(-1, -18); ctx.lineTo(-0.3, -13); ctx.fill();
  ctx.beginPath(); ctx.moveTo(2, -13); ctx.lineTo(1, -18); ctx.lineTo(0.3, -13); ctx.fill();
  // glowing veins
  ctx.globalCompositeOperation = 'lighter';
  const vp = 0.5 + 0.3 * Math.sin(t * 4);
  ctx.strokeStyle = 'rgba(90,255,190,' + vp.toFixed(2) + ')'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, 10); ctx.moveTo(0, -2); ctx.quadraticCurveTo(-3, 0, -4.5, 3); ctx.moveTo(0, -2); ctx.quadraticCurveTo(3, 0, 4.5, 3); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#10241c'; ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(90,255,190,0.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, TAU); ctx.stroke();
  ctx.restore();
}
function drawShellAt(cx, cy, list, k) {
  // root tendrils: each graft is tied back to the ship
  ctx.lineWidth = 0.8;
  for (const g of list) {
    const [x, y] = g.pos, mx = (cx + x) / 2 + Math.sin(t * 3 + g.slot) * 2.5, my = (cy + y) / 2 + Math.cos(t * 3 + g.slot) * 2.5;
    ctx.strokeStyle = graftColor(g, 0.16 + g.ring * 0.03);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(mx, my, x, y); ctx.stroke();
  }
  // glow
  ctx.globalCompositeOperation = 'lighter';
  for (const g of list) {
    const [x, y] = g.pos, ripe = g.age >= RIPE_TIME;
    ctx.fillStyle = graftColor(g, ripe ? 0.3 + 0.15 * Math.sin(t * 8 + g.slot) : 0.18);
    ctx.beginPath(); ctx.arc(x, y, ripe ? 6.5 : 5.2, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // seed cells: membrane, cytoplasm, nucleus
  for (const g of list) {
    const [x, y] = g.pos, ripe = g.age >= RIPE_TIME, r = ripe ? 3.9 : 3.4, a = Math.atan2(y - cy, x - cx);
    ctx.fillStyle = graftColor(g, 0.75);
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.15, r, a, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(240,255,240,0.6)'; ctx.lineWidth = 0.7; ctx.stroke();
    ctx.fillStyle = ripe ? '#a85a12' : '#2f7a52';
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8, r * 0.42, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x - r * 0.5, y - r * 0.6, 1.1, 1.1);
  }
}
function liveShell() {
  const list = [];
  for (const ring of rings) for (const g of ring) if (g) list.push({ ring: g.ring, slot: g.slot, age: g.age, pos: graftPos(g) });
  return list;
}
function drawPlayer() {
  const p = player;
  if (!p.alive) return;
  if (p.inv > 0 && Math.floor(t * 18) % 2 === 0) ctx.globalAlpha = 0.4;
  drawShip(p.x, p.y);
  ctx.globalAlpha = 1;
  drawShellAt(p.x, p.y, liveShell(), shellK);
  if (relHeld && !relDone && relHeldT > 0.08 && graftCount()) {
    const k = clamp(relHeldT / 0.4, 0, 1);
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 38 * shellK, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
    const pv = previewRelease(true);
    txt('+' + pv.pts + (pv.n >= 12 ? '  CHAIN+' : ''), p.x, p.y - 44 * shellK, 9, pv.n >= 12 ? '#b8ffcf' : '#ffd79a', 'center');
  }
}
function drawCore() {
  const p = player;
  if (!p.alive || state === 'title') return;
  const glow = clamp(1 - (p.nearD - 6) / 34, 0, 1);
  ctx.globalCompositeOperation = 'lighter';
  const cg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9 + glow * 7);
  cg.addColorStop(0, 'rgba(255,255,255,' + (0.5 + glow * 0.4).toFixed(2) + ')'); cg.addColorStop(1, 'rgba(160,255,220,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(p.x, p.y, 9 + glow * 7, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, 4.6, 0, TAU); ctx.stroke();
  if (focusing) {
    ctx.strokeStyle = 'rgba(184,255,207,0.8)'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(184,255,207,0.8)';
    ctx.fillRect(p.x - 15, p.y - 0.5, 4, 1); ctx.fillRect(p.x + 11, p.y - 0.5, 4, 1); ctx.fillRect(p.x - 0.5, p.y - 15, 1, 4); ctx.fillRect(p.x - 0.5, p.y + 11, 1, 4);
  }
}


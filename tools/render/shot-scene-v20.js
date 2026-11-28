t = 2.3; FL = false; state = 'play';
ctx.setTransform(PXS, 0, 0, PXS, 0, 0);
ctx.fillStyle = '#141a26'; ctx.fillRect(0, 0, 360, 640);
// background ships
scroll = 400; drawCruiser(70, 300, 1.3, 0.6); drawCruiser(300, 470, 1.6, 0.6); drawWreck({ x: 250, y: 200, k: 0, dx: -9 });
Object.assign(player, { x: 180, y: 585, alive: true, nearD: 40, inv: 0 });
eBullets = [];
const step = (T) => { for (let k = 0; k < T / 0.02; k++) for (const b of eBullets) { if (b.mv) bulletMove(b, 0.02); b.x += b.vx * 0.02; b.y += b.vy * 0.02; } };
// a wall with a gap, a lattice, a rod fan, petals, a stopped ring, weaving streams, coiling arms
gapWall(20, 66, 48); step(1.2);
lattice(90, 150, 16, 68, 0.3, 0.55); step(0.5);
rodFan(270, 120, aim(270, 120), 5, 0.28, 3, 78, 108); step(1.2);
for (let i = 0; i < 14; i++) { for (const s of [-1, 1]) weave(180 + s * 30, 300, Math.PI / 2 - s * 0.25, 105, 2.6, 4, s > 0 ? 0 : Math.PI / 4); step(0.1); }
stopAim(80, 420, 12, 110, 0, 0.85, 118); step(0.8);
for (let i = 0; i < 14; i++) { for (let k = 0; k < 3; k++) eshotX(290, 330, i * 0.2 + k * TAU / 3, 90, { av: 0.5, avT: 2.5 }); step(0.09); }
petals(300, 250, 6, 70, 0.2); step(0.7);
eBullets = eBullets.filter(b => b.y > -10 && b.y < 640 && b.x > -10 && b.x < 370);
for (const b of eBullets) { ctx.fillStyle = b.thorn ? '#ff4060' : '#ff9cc8'; ctx.fillRect(b.x - 2, b.y - 2, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(b.x - 0.5, b.y - 0.5, 1, 1); }
// shattered plates
parts = []; shatter({ x: 70, y: 520, big: true }); for (let k = 0; k < 12; k++) updateParts(0.02); drawParts();
const list = [];
for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si += (ri === 2 ? 2 : 1)) { const a = si * TAU / RING_N[ri] + ri * 0.3, r = RING_R[ri]; list.push({ ring: ri, slot: si, age: (si % 3) ? 5 : 1, fly: 0, pos: [180 + Math.cos(a) * r, 585 + Math.sin(a) * r] }); }
drawShip(180, 585); drawShellAt(180, 585, list, 1); drawCore();

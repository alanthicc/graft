// every bullet pattern on its own, each a third-size view of the full screen after it has had time to open
t = 2.3; FL = false; state = 'play';
ctx.setTransform(PXS, 0, 0, PXS, 0, 0);
ctx.fillStyle = '#141a26'; ctx.fillRect(0, 0, 360, 640);
Object.assign(player, { x: 180, y: 585, alive: true, nearD: 40, inv: 0 });
const step = (T) => { for (let k = 0; k < T / 0.02; k++) for (const b of eBullets) { if (b.mv) bulletMove(b, 0.02); b.x += b.vx * 0.02; b.y += b.vy * 0.02; } };
const P = [
  () => { rodFan(180, 120, aim(180, 120), 5, 0.3, 4, 70, 125); step(1.6); },
  () => { for (let i = 0; i < 3; i++) { lattice(180, 120, 16, 68, i * 0.4, 0.55); step(1.3); }; },
  () => { stopAim(180, 120, 12, 110, 0, 0.85, 118); step(0.84); },
  () => { stopAim(180, 120, 12, 110, 0, 0.85, 118); step(1.6); },
  () => { petals(180, 160, 6, 70, 0.2); step(1.8); },
  () => { for (let i = 0; i < 3; i++) { gapWall(40, 66, 48); step(1.5); } },
  () => { for (let i = 0; i < 30; i++) { for (let k = 0; k < 3; k++) eshotX(180, 120, i * 0.2 + k * TAU / 3, 90, { av: 0.5, avT: 2.5 }); step(0.09); } },
  () => { for (let i = 0; i < 40; i++) { for (const s of [-1, 1]) weave(180 + s * 30, 140, Math.PI / 2 - s * 0.25, 105, 2.6, 4, s > 0 ? 0 : Math.PI / 4); step(0.1); } },
  () => { for (let i = 0; i < 3; i++) { lattice(180, 120, 10, 125, i, 0.8, true); step(0.95); } },
];
P.forEach((f, i) => {
  eBullets = []; f();
  const ox = (i % 3) * 120, oy = Math.floor(i / 3) * 213.3;
  ctx.fillStyle = '#2a3346'; ctx.fillRect(ox, oy, 120, 0.5); ctx.fillRect(ox, oy, 0.5, 213);
  ctx.fillStyle = '#7fd4ff'; ctx.fillRect(ox + 60 - 1, oy + 585 / 3 - 1, 2, 2);
  for (const b of eBullets) { if (b.x < 0 || b.x > 360 || b.y < 0 || b.y > 640) continue; ctx.fillStyle = b.thorn ? '#ff4060' : '#ff9cc8'; ctx.fillRect(ox + b.x / 3 - 1, oy + b.y / 3 - 1, 2, 2); }
});

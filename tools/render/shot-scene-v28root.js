startStage = 5; startGame(); holdTimeline = true; player.enter = 0; player.y = 540; player.x = 180;
for (let i = 0; i < 60; i++) update(1 / 60);
startRoot();
for (let i = 0; i < 60 * 7; i++) { update(1 / 60); player.inv = 9; }
for (let k = 0; k < 9; k++) buds.push({ x: 120 + k * 15, y: 420 + (k % 3) * 14, vx: 0, vy: 0, t: k, r: k, pull: 0, tier: Math.floor(k / 3) });
banner = null; toast = null; render();

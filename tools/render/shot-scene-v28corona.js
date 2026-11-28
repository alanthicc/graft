startStage = 3; startGame(); holdTimeline = true; player.enter = 0; player.y = 540; player.x = 180;
for (let i = 0; i < 60; i++) update(1 / 60);
lancer(180, { mode: 'spokes', n: 3, ty: 140, life: 8 }); moth(70, { ty: 260 }); moth(290, { ty: 240 });
for (let i = 0; i < 60 * 5.2; i++) { update(1 / 60); player.inv = 9; }
banner = null; toast = null; render();

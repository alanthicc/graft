startStage = 2; startGame(); holdTimeline = true; player.enter = 0; player.y = 520; player.x = 150;
for (let i = 0; i < 60 * 15; i++) { update(1 / 60); player.inv = 9; }
lancer(90, { mode: 'fan', ty: 150 }); lancer(270, { mode: 'sweep', ty: 120 }); mite(200, 1);
for (let i = 0; i < 60 * 2.35; i++) { update(1 / 60); player.inv = 9; }
banner = null; toast = null; render();

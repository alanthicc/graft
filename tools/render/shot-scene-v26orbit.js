startStage = 2; startGame(); holdTimeline = true; player.enter = 0; player.y = 520; player.x = 180;
for (let i = 0; i < 60 * 2.6; i++) { update(1 / 60); player.inv = 9; }
lamprey(80); turret(290); mite(120, 1); mite(200, -1);
for (let i = 0; i < 60 * 1.6; i++) { update(1 / 60); player.inv = 9; }
banner = null; toast = null; render();

startStage = 4; startGame(); holdTimeline = true; player.enter = 0; player.y = 520; player.x = 180;
for (let i = 0; i < 60; i++) update(1 / 60);
startFirstGraft();
for (let i = 0; i < 60 * 2.2; i++) { update(1 / 60); player.inv = 9; }
banner = null; toast = null; render();

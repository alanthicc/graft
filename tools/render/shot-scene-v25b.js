startStage = 1; startGame(); holdTimeline = true; launch = null; player.enter = 0; player.y = 540; player.x = 180;
for (let i = 0; i < 30; i++) update(1 / 60);
startBoss();
for (let i = 0; i < 60 * 5; i++) { update(1 / 60); player.inv = 9; }
eBullets.length = 0; parts.length = 0; banner = null; toast = null;
render();

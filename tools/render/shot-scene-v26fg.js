startStage = 4; startGame(); holdTimeline = true; player.enter = 0; player.y = 520; player.x = 120;
for (let i = 0; i < 60; i++) update(1 / 60);
startFirstGraft();
for (let i = 0; i < 60 * 6.5; i++) { update(1 / 60); player.inv = 9; }
const f = enemies.find(e => e.type === 'firstgraft'); f.hp = 0; f.onZero(f); f.hp = 0; f.onZero(f);
for (let i = 0; i < 60 * 1.5; i++) { update(1 / 60); player.inv = 9; }
banner = null; toast = null; render();

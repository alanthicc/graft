startStage = 4; startGame(); holdTimeline = true; player.enter = 0; player.y = 520; player.x = 180;
for (let i = 0; i < 60; i++) update(1 / 60);
startChoir(); clot(80, { y: 300 }); clot(290, { y: 250, sz: 1 }); antibody(60); antibody(300); valvePair({ y: 300 });
for (let i = 0; i < 60 * 5.5; i++) { update(1 / 60); player.inv = 9; }
banner = null; toast = null; render();

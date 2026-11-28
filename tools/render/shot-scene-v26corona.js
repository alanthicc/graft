startStage = 3; startGame(); holdTimeline = true; player.enter = 0; player.y = 520; player.x = 180;
for (let i = 0; i < 60; i++) update(1 / 60);
startCorona(); moth(70, { ty: 260 }); mine(290); weaverPair('bar', 180, { w: 90 });
for (let i = 0; i < 60 * 5.5; i++) { update(1 / 60); player.inv = 9; }
flare(430, { quiet: true });
for (let i = 0; i < 60 * 1.7; i++) { update(1 / 60); player.inv = 9; }
banner = null; toast = null; render();

startStage = 5; startGame(); holdTimeline = true; player.enter = 0; player.y = 540; player.x = 180;
for (let i = 0; i < 60; i++) update(1 / 60);
startTesseract(); prismLine(3, 300); seer(70, { ty: 330 });
for (let i = 0; i < 60 * 6; i++) { update(1 / 60); player.inv = 9; }
banner = null; toast = null; render();

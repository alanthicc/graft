startStage = 2; startGame(); holdTimeline = true; player.enter = 0; player.y = 520; player.x = 180;
for (let i = 0; i < 60; i++) update(1 / 60);
startMatriarch();
lamprey(70); turret(300); const h = sower(250, { ty: 300 }); leech(250); mite(100, 1);
for (let i = 0; i < 60 * 4.2; i++) { update(1 / 60); player.inv = 9; }
const L = enemies.find(e => e.type === 'leech'); console.log('leech', L && L.mode, 'boss', bossRef && bossRef.phase, enemies.map(e=>e.type).join(','));
eBullets.length = 0; parts.length = 0; banner = null; toast = null;
render();

t = 2.3; FL = false;

const T = (x, y) => ctx.setTransform(PXS, 0, 0, PXS, 0, 0);
T();
drawDrone({ x: 50, y: 60, t: 1.1, x0: 50 });
drawDrone({ x: 120, y: 60, t: 1.35, x0: 120 });
drawSower({ x: 230, y: 70, t: 0.7, shotT: 0.3 });
drawNeedler({ x: 320, y: 60, t: 0.2, phase: 1 });
drawBloom({ x: 40, y: 150, t: 0.5, x0: 40 });
drawBloom({ x: 80, y: 160, t: 1.5, x0: 80 });
drawHusk({ x: 150, y: 160, t: 0.5 });
drawGate({ x: 100, y: 300, t: 0.5, spin: 0.4 });
drawWarden({ x: 250, y: 300, t: 0.5, spin: 0.3, stage: 1 });
drawWarden({ x: 100, y: 500, t: 0.5, spin: 0.9, stage: 3 });
drawWarden({ x: 260, y: 500, t: 0.5, spin: 0.9, stage: 2, invuln: true });

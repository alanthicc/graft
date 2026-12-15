// ---------- destructibles: supply pods, vaults and graft cores (Dec 7, Pat's "Yes" to the plan) ----------
// Things to break that aren't enemies, built round grazing and the release. Harmless: they never shoot, your ship flies
// over them (noTouch), and enemy bullets pass through them. Drawn like enemies (ink outline, full brightness, the hit
// lift, a cracked frame), never dimmed like background. Art: Dec 8, one tech pod and vault skin for every stage from
// Pat's Gemini pictures (tools/art/fx/techpod_scene.py); the graft core is still tools/art/fx/caches.py's.
//  - a supply pod falls slowly; shoot it open for medals and a spray of steel plates.
//  - a vault is armoured: shots only scratch it (they fly on over it, so it never screens an enemy). A release cracks it.
//  - a graft core (pickup gold) is in every vault and in a few pods at fixed spots. Catching it grafts a ring of ripe
//    plates onto your shell and scores big.
const CORE_GIFT = 12, CORE_PTS = 5000;
let cores = [], vaultTold = false;
// a cache sits under the enemies: moved to the front of the list so it is drawn first
function underAll(e) { const i = enemies.indexOf(e); if (i > 0) { enemies.splice(i, 1); enemies.unshift(e); } return e; }
function supplyPod(x, o) {
  o = o || {};
  return underAll(spawn({ type: 'pod', cache: true, noTouch: true, x, x0: x, y: -34, hp: 30, score: 800, buds: 14, budSpd: 170, core: !!o.core, bounty: o.bounty,   // Dec 8 Pat: more hit points, more medals
    boxes: [[-15, 0, 12], [0, 0, 12], [15, 0, 12]],   // Dec 8: the tech pod lies on its side (Pat), 57 x 25
    update(e, dt) {
      e.t += dt; e.y += 40 * dt; e.x = e.x0 + Math.sin(e.t * 0.9) * 3;
      if (e.y > H + 40) e.gone = true;
    },
    onDeath(e) { sfx.boom(e.x); spark(e.x, e.y, 8, '#ffb347', 120); if (e.core) dropCore(e.x, e.y); if (e.bounty) { bioStat('podK'); goalMeet(e.bounty); } },
    draw: drawPod }));
}
function vault(x, o) {
  o = o || {};
  if (!vaultTold) { vaultTold = true; showToast('RELEASE YOUR SHELL TO CRACK THE VAULT', '#ffb347'); }
  return underAll(spawn({ type: 'vault', cache: true, noTouch: true, needRelease: true, thru: true, big: true, x, y: -40, ty: o.ty || 150, hold: o.hold || 6,
    hp: 16, score: CORE_PTS, buds: 18, budSpd: 190, boxes: [[0, 0, 23]],   // Dec 8 Pat: more medals   // Dec 8: the tech vault, 60 across
    update(e, dt) {
      e.t += dt;
      if (e.t < e.hold + 2) e.y += (e.ty - e.y) * Math.min(1, dt * 1.6);
      else e.y += 90 * dt;
      if (e.scratch > 0) e.scratch -= dt;
      if (e.y > H + 50) e.gone = true;
    },
    onDeath(e) { sfx.boomBig(e.x); spark(e.x, e.y, 14, '#ffd27a', 160); dropCore(e.x, e.y); },
    draw: drawVault }));
}
// a shot over a vault: a steel scratch where it crosses, and the shot flies on
function vaultScratch(e, x, y) {
  if (e.scratch > 0) return;
  e.scratch = 0.06; parts.push({ x, y, vx: rand(-50, 50), vy: rand(20, 70), life: 0.14, max: 0.14, size: 1.6, kind: 'spark', color: '#c8d6e6' });
  if (gate('vaultPing', 140)) sfx.ping();
}
// Dec 8 Pat: the strip light runs up and down the fixture (st_*_run0-11, tools/art/fx/techpod_run.py), end to end and back
function runFrame(t, per) { const N = 12, q = Math.floor((t / per) * (2 * N - 2)) % (2 * N - 2); return q < N ? q : 2 * N - 2 - q; }
function drawRun(k, x, y, t, per) { const r = k + '_run' + runFrame(t, per); if (artOk(r)) spr(r, x, y, 1); }
function drawPod(e) {
  scaledAt(e.x, e.y, ENEMY_S, () => {
    const k = e.hp < e.maxhp * 0.5 ? 'st_pod1' : 'st_pod0';
    if (!artOk(k)) return;
    spr(k, e.x, e.y, 1);
    sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.5 + 0.3 * Math.sin(e.t * 5));
    drawRun(k, e.x, e.y, e.t, 1.5);
    // Dec 8 (Pat): the blue strip's light spills past the pod, breathing with the strip
    sprGlow(k + '_halo', e.x, e.y, 1, 0, 0.75 + 0.25 * Math.sin(e.t * 5));
  });
  // a pod with a core in it glints gold through its light strip now and then, for those who look
  if (e.core && (e.t % 2.2) < 0.18) { const gx = e.x + 6, gy = e.y - 0.5; ctx.fillStyle = '#fffbd8'; ctx.fillRect(gx - 0.5, gy - 2, 1, 4); ctx.fillRect(gx - 2, gy - 0.5, 4, 1); }
}
function drawVault(e) {
  scaledAt(e.x, e.y, ENEMY_S, () => {
    const k = e.hp < e.maxhp ? 'st_vault1' : 'st_vault0';
    if (!artOk(k)) return;
    spr(k, e.x, e.y, 1);
    sprGlow(k + '_glow', e.x, e.y, 1, 0, e.hp < e.maxhp ? 0.8 + 0.2 * Math.sin(e.t * 9) : 0.5 + 0.3 * Math.sin(e.t * 3));
    drawRun(k, e.x, e.y, e.t, e.hp < e.maxhp ? 0.8 : 1.8);   // a cracked vault's light races
    sprGlow(k + '_halo', e.x, e.y, 1, 0, e.hp < e.maxhp ? 0.85 + 0.15 * Math.sin(e.t * 9) : 0.75 + 0.25 * Math.sin(e.t * 3));
  });
}
// ---------- the graft core ----------
function dropCore(x, y) { cores.push({ x, y, vx: 0, vy: -95, t: 0, pull: 0 }); }
function updateCores(dt) {
  const p = player;
  for (const c of cores) {
    c.t += dt;
    const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy) || 1;
    if (p.alive && d < BUD_MAG + 10 + (c.pull ? 30 : 0)) {
      c.pull = Math.min(1, c.pull + dt * 3); const acc = 700 * (0.4 + c.pull);
      c.vx += dx / d * acc * dt; c.vy += dy / d * acc * dt; c.vx *= 1 - dt * 3; c.vy *= 1 - dt * 3;
      if (d < BUD_GET + 4) { c.got = true; catchCore(c); }
    } else {
      c.pull = 0;
      c.vx += (Math.sin(c.t * 1.7) * 10 - c.vx) * Math.min(1, dt * 2);
      c.vy += (BUD_FALL * 0.8 - c.vy) * Math.min(1, dt * 1.4);
    }
    c.x = clamp(c.x + c.vx * dt, 8, W - 8); c.y += c.vy * dt;
    if (Math.random() < dt * 14) parts.push({ x: c.x + rand(-5, 5), y: c.y + rand(-5, 5), vx: 0, vy: -14, life: 0.3, max: 0.3, size: 1.4, kind: 'spark', color: '#ffe060' });
    if (c.y > H + 14) c.lost = true;
  }
  cores = cores.filter(c => !c.got && !c.lost);
}
function catchCore(c) {
  const p = player;
  let n = 0;
  for (let i = 0; i < CORE_GIFT; i++) { const g = addGraft(c.x, c.y); if (!g) break; g.age = RIPE_TIME; n++; }
  stats.grafts += n;
  const pts = Math.round((CORE_PTS + (n ? 0 : CORE_PTS)) * chainMult());   // a full shell takes the core as score
  addScore(pts);
  popup(p.x, p.y - 46, 'GRAFT CORE' + (n ? '  +' + n : '') + '  ' + pts, '#ffe060');
  parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: 78, kind: 'wave' });
  spark(c.x, c.y, 20, '#ffe060', 200); spark(p.x, p.y, 12, '#ffd79a', 160);
  flash = Math.max(flash, 0.1); sfx.shellBloom(p.x);
  if (graftCount() === 36) fullGraftEvent();
}
function drawCores() {
  for (const c of cores) {
    const k = 'st_core' + (Math.floor(c.t * 6) % 4);
    if (!artOk(k)) continue;
    // pickup language, like the medals: white corner brackets breathing round it
    const pulse = 0.75 + 0.25 * Math.sin(c.t * 7), q = 11 + 1.5 * pulse, L = 3;
    ctx.globalAlpha = 0.6 + 0.35 * pulse; ctx.fillStyle = '#ffffff';
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.fillRect(c.x + sx * q - (sx > 0 ? L : 0), c.y + sy * q - 0.5, L + 1, 1); ctx.fillRect(c.x + sx * q - 0.5, c.y + sy * q - (sy > 0 ? L : 0), 1, L + 1); }
    ctx.globalAlpha = 1;
    scaledAt(c.x, c.y, ENEMY_S, () => { spr(k, c.x, c.y, 1); sprGlow(k + '_glow', c.x, c.y, 1, 0, 0.45 + 0.3 * pulse); });
  }
}
function cachesReset() { cores = []; vaultTold = false; }

// ---------- plates that mutate ----------
// Hold a plate long enough and it turns into something more than armour. Which kind depends on where it grew:
// hull plates (ring 0) turn to SAP: amber veins that regrow a torn socket near them every few seconds.
// Wing and tail plates (ring 1) turn to BARB: two thorns sprout and fire a small homing barb at the nearest enemy.
// Gunship plates (ring 2) turn to MIRROR: polished steel that bounces the next red thorn back at whoever fired it,
// then dulls for a while before it shines again. Release and overgrowth throw mutated plates off like any other.
const MUT_TIME = 14, MUT_KIND = ['sap', 'barb', 'mirror'];
const MUT_COL = { sap: '#ff5a5a', barb: '#9fff6a', mirror: '#bff4ff' };
const mutShots = [], mutVeins = [];
let mutOn = true;
function mutOf(g) { return g && g.fly <= 0 && g.age >= MUT_TIME && mutOn ? MUT_KIND[g.ring] : null; }
function updateMut(dt) {
  if (state !== 'play' || !player.alive) { mutShots.length = 0; mutVeins.length = 0; return; }
  for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) {
    const g = rings[ri][si], m = mutOf(g); if (!m) continue;
    if (!g.mutT) {
      // the moment it turns: a pop of spores in its colour
      g.mutT = 1; g.mutCd = 0.6 + Math.random() * 0.8; g.mirrorCd = 0;
      const [x, y] = slotPos(ri, si); spark(x, y, 7, MUT_COL[m], 90); spark(x, y, 3, '#ffffff', 60);
      if (actx && !muted && gate('mut', 90)) { tone(m === 'mirror' ? 1760 : m === 'barb' ? 660 : 440, 0.08, 'triangle', 0.05, 1.5); }
    }
    g.mutT += dt;
    if (m === 'barb') {
      g.mutCd = Math.max(0, g.mutCd - dt);
      const tg = nearestTarget(player.x, player.y - 40, 1);
      if (g.mutCd <= 0 && tg) {
        g.mutCd = 1.5 + Math.random() * 0.4;
        const [x, y] = slotPos(ri, si), a = Math.atan2(tg.y - y, tg.x - x);
        mutShots.push({ kind: 'barb', x, y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 60, t: 0, life: 2.2 });
        spark(x, y, 2, '#9fff6a', 60);
      }
    } else if (m === 'mirror') { g.mirrorCd = Math.max(0, g.mirrorCd - dt); g.flashM = Math.max(0, (g.flashM || 0) - dt); }
    else if (m === 'sap') {
      if (Math.random() < dt * 1.2) { const [x, y] = slotPos(ri, si); parts.push({ x, y: y + 2, vx: 0, vy: 50, life: 0.5, max: 0.5, size: 2, kind: 'spark', color: '#ff5a5a' }); }
      g.mutCd -= dt;
      if (g.mutCd <= 0) {
        g.mutCd = 5;
        // the nearest raw socket grows a fresh plate, fed along a vein of sap
        const [x0, y0] = slotPos(ri, si); let best = null, bd = 1e9;
        for (const k in lpSocks) { const r2 = k / 100 | 0, s2 = k % 100; if (rings[r2][s2]) continue; const [x, y] = slotPos(r2, s2), d = (x - x0) ** 2 + (y - y0) ** 2; if (d < bd) { bd = d; best = [r2, s2]; } }
        if (best) mutVeins.push({ from: [ri, si], to: best, t: 0, dur: 0.5 });
      }
    }
  }
  for (let i = mutVeins.length - 1; i >= 0; i--) {
    const v = mutVeins[i]; v.t += dt;
    if (v.t >= v.dur) {
      const [r2, s2] = v.to;
      if (!rings[r2][s2]) { const g = rings[r2][s2] = { ring: r2, slot: s2, age: bioLook ? RIPE_TIME : 0, fly: 0.12, fx: 0, fy: 0, regrow: true }; [g.fx, g.fy] = slotPos(r2, s2); graftFeelAdd(g); const [x, y] = slotPos(r2, s2); spark(x, y, 5, '#ff5a5a', 80); popup(x, y - 10, 'REGROWN', '#ff9a90'); }
      mutVeins.splice(i, 1);
    }
  }
  for (let i = mutShots.length - 1; i >= 0; i--) {
    const s = mutShots[i]; s.t += dt; s.life -= dt;
    let spd = Math.hypot(s.vx, s.vy), ang = Math.atan2(s.vy, s.vx);
    const tg = nearestTarget(s.x, s.y, 1);
    if (tg && s.t > 0.08) { const goal = Math.atan2(tg.y - s.y, tg.x - s.x); let da = goal - ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; ang += clamp(da, -7 * dt, 7 * dt); }
    spd = Math.min(s.kind === 'mirror' ? 520 : 420, spd + 700 * dt);
    s.vx = Math.cos(ang) * spd; s.vy = Math.sin(ang) * spd; s.x += s.vx * dt; s.y += s.vy * dt;
    if (Math.random() < 0.5) parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.18, max: 0.18, size: 2, kind: 'spark', color: s.kind === 'mirror' ? '#dff8ff' : '#9fff6a' });
    const blocked = (e) => e.invuln || !!e.thru;
    const e = shotTarget(s.x, s.y, 3, blocked);
    if (e && !passOver(e, blocked)) { damage(e, s.kind === 'mirror' ? 3 : 0.8, 1); spark(s.x, s.y, 4, s.kind === 'mirror' ? '#dff8ff' : '#9fff6a', 100); mutShots.splice(i, 1); continue; }
    if (s.life <= 0 || s.y < -20 || s.y > H + 20 || s.x < -20 || s.x > W + 20) mutShots.splice(i, 1);
  }
}
// a red thorn is about to break plate (ri, si): a shining mirror plate bounces it back instead
function mutMirror(ri, si, b) {
  const g = rings[ri][si];
  if (mutOf(g) !== 'mirror' || g.mirrorCd > 0) return false;
  g.mirrorCd = 8; g.flashM = 0.25;
  const a = Math.atan2(-b.vy, -b.vx);
  mutShots.push({ kind: 'mirror', x: b.x, y: b.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, t: 0, life: 2 });
  spark(b.x, b.y, 6, '#dff8ff', 130); spark(b.x, b.y, 3, '#ffffff', 80); popup(b.x, b.y - 10, 'DEFLECT', '#dff8ff');
  if (actx && !muted && gate('mirror', 60)) { tone(2400, 0.05, 'square', 0.03); tone(1200, 0.12, 'triangle', 0.05, 2); }
  return true;
}
// mutation art, drawn in ship space on top of the plates (called from drawArmour)
function drawMut(list, layer, lv) {
  for (const g0 of list) {
    // the draw list may hold copies; the live graft carries the mutation's timers
    const g = (rings[g0.ring] && rings[g0.ring][g0.slot]) || g0, m = mutOf(g0) && mutOf(g); if ((layer === 'under') !== lpUnder(g.ring) || g.fly > 0 || spGone(g.ring, g.slot)) continue;
    const p = lpIndex(g.ring, g.slot), r = LP[lv][p], cx = r[0], cy = r[1], rad = r[6];
    if (!m) {
      // v35: a held plate calcifies, steel hardening into bone over its MUT_TIME, so a mutation is seen coming
      const c = clamp(((g.age || 0) - 3) / (MUT_TIME - 3), 0, 1);
      if (c > 0) { ctx.globalAlpha = c * c * (3 - 2 * c) * 0.9; spr('st_lpm' + lv + '_' + p, 0, 0, 1); ctx.globalAlpha = 1; }
      continue;
    }
    const ox = cx - r[4], oy = cy - r[5], L = Math.hypot(ox, oy) || 1, ux = ox / L, uy = oy / L, nx = -uy, ny = ux;
    const grow = Math.min(1, (g.mutT || 0) * 3);
    // the plate is bone now (art: tools/art/fx/mutate_plates.py); a spent mirror plate shows its steel again
    const dull = m === 'mirror' && g.mirrorCd > 0;
    ctx.globalAlpha = (0.9 + 0.1 * grow) * (dull ? 0.35 : 1); spr('st_lpm' + lv + '_' + p, 0, 0, 1); ctx.globalAlpha = 1;
    if (m === 'barb') {
      // two thorns sprout outward from the plate, green-tipped, and swell before each shot
      // v45 (Pat: "sometimes they are way way too long"): the swell is capped, so a barb waiting with no target
      // in range no longer grows its thorns on and on; they stay short
      const pump = 1 + 0.3 * clamp(1 - (g.mutCd || 0) * 2.5, 0, 1);
      for (const s of [-1, 1]) {
        const bx = cx + nx * s * rad * 0.3, by = cy + ny * s * rad * 0.3, dx = ux * 0.85 + nx * s * 0.45, dy = uy * 0.85 + ny * s * 0.45, len = Math.min(6, 2.5 + rad * 0.75) * grow * pump;
        ctx.fillStyle = '#0c1208'; tLine(bx, by, bx + dx * len, by + dy * len, 1.5);
        ctx.fillStyle = '#86b452'; tLine(bx, by, bx + dx * len * 0.9, by + dy * len * 0.9, 0.8);
        ctx.fillStyle = '#d8ffb0'; tLine(bx, by, bx + dx * len * 0.55, by + dy * len * 0.55, 0.3);
        ctx.fillStyle = '#c8ff8a'; tDisc(bx + dx * len, by + dy * len, 0.55);
      }
    } else if (m === 'mirror') {
      // now and then a glint runs across a shining plate, a few plates at a time
      const u = ((t * 0.45 + g.slot * 0.61) % 2.4);
      if (!dull && u < 1) {
        const v = u * 2 - 1, gx = cx + nx * rad * v, gy = cy + ny * rad * v;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(u * Math.PI);
        ctx.fillStyle = '#ffffff'; tLine(gx - ux * rad * 0.6, gy - uy * rad * 0.6, gx + ux * rad * 0.6, gy + uy * rad * 0.6, 0.45);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      if (g.flashM > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, g.flashM * 4); ctx.fillStyle = '#ffffff'; tDisc(cx, cy, rad * 1.1); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    } else {
      // a bead of red sap swells at the plate's edge and drips
      const bead = 0.3 + 0.4 * ((t * 0.8 + g.slot * 0.3) % 1), bx = cx + ux * rad * 0.7, by = cy + uy * rad * 0.7;
      ctx.fillStyle = '#3a060c'; tDisc(bx, by, bead * 1.4 + 0.3); ctx.fillStyle = '#e8404a'; tDisc(bx, by, bead * 1.4); ctx.fillStyle = '#ffc8c0'; tDisc(bx - 0.25, by - 0.25, bead * 0.45);
    }
  }
}
function drawMutFx() {
  for (const v of mutVeins) {
    const [x0, y0] = slotPos(v.from[0], v.from[1]), [x1, y1] = slotPos(v.to[0], v.to[1]), u = Math.min(1, v.t / v.dur);
    ctx.fillStyle = '#3a060c'; tLine(x0, y0, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 2);
    ctx.fillStyle = '#ff5a5a'; tLine(x0, y0, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 1);
    ctx.fillStyle = '#ffc8c0'; tDisc(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 1.6);
  }
  for (const s of mutShots) {
    const a = Math.atan2(s.vy, s.vx), c = Math.cos(a), sn = Math.sin(a);
    if (s.kind === 'barb') {
      ctx.fillStyle = '#10160a'; tLine(s.x - c * 6, s.y - sn * 6, s.x + c * 3, s.y + sn * 3, 2.4);
      ctx.fillStyle = '#5d7a3a'; tLine(s.x - c * 5, s.y - sn * 5, s.x + c * 2, s.y + sn * 2, 1.2);
      ctx.fillStyle = '#9fff6a'; tDisc(s.x + c * 3, s.y + sn * 3, 1.1);
    } else {
      ctx.globalCompositeOperation = 'lighter'; pxGlow(s.x, s.y, 8, 'rgba(190,240,255,0.7)'); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#dff8ff'; tLine(s.x - c * 7, s.y - sn * 7, s.x + c * 3, s.y + sn * 3, 2.2); ctx.fillStyle = '#ffffff'; tDisc(s.x + c * 3, s.y + sn * 3, 1.4);
    }
  }
}
function mutClear() { mutShots.length = 0; mutVeins.length = 0; }

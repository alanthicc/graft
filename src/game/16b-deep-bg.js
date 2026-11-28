// ---------- backgrounds above the sky: orbit, the corona, the heart ----------
// Stage 2 opens as the ship breaks out of the air: the blue of the sky thins to black, the world's curve
// drops away below, and the hive's debris drifts past. Stage 3 crosses the face of a dying red star with the
// hive's comb nest between you and its light. Stage 4 is inside the hive's heart, and it beats.
let bgT = 0;                 // seconds since the stage began, paused only when the game is
const DEEP_K = 0.45;         // the near layers' scroll speed; things fixed to them (turrets on rock) move with it
function deepTile(k, speed) { if (artOk(k)) skyTile(k, speed); }
function speedLines(rgba) {
  const sl = clamp((scrollV - 60) / 140, 0, 2.5);
  if (sl < 0.05 || !PIX) return;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(Math.min(0.2, 0.1 * sl));
  for (const r of RUSH) { const y = (r.y + scroll * r.k) % (H + 60) - 30; pxLine(r.x, y, r.x, y - 10 - 26 * sl * r.k, 0.5); }
  ctx.globalCompositeOperation = 'source-over';
}
// Stage 2: high orbit
function drawOrbit() {
  ctx.fillStyle = '#04050c'; ctx.fillRect(-20, -20, W + 40, H + 40);
  deepTile('space_far', 0.05);
  // twinkle: a few stars flare and fade
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) {
    const ph = (t * 0.3 + hash(i * 5.3)) % 1, a = Math.max(0, Math.sin(ph * Math.PI)) ** 4;
    if (a < 0.05) continue;
    const x = hash(i * 9.1) * W, y = ((hash(i * 2.7) * H + scroll * 0.05) % H);
    ctx.globalAlpha = a; ctx.fillStyle = '#dfe8ff'; ctx.fillRect(Math.round(x * PXS) / PXS - 1.5, Math.round(y * PXS) / PXS, 3.5, 0.5); ctx.fillRect(Math.round(x * PXS) / PXS, Math.round(y * PXS) / PXS - 1.5, 0.5, 3.5);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // the hive's nest, far ahead and slowly growing, lit by the planet
  const nestK = clamp(bgT / 95, 0, 1);
  drawHive(250, 120 + 10 * Math.sin(t * 0.2), 0.5 + 0.5 * nestK, 0.15 + 0.35 * nestK);
  // the world falling away below
  if (artOk('planet') && bgT < 14) {
    const y = 300 + 18 * bgT + 9 * bgT * bgT;
    if (y < H + 10) ctx.drawImage(SPR.planet.im, -20, Math.round(y * PXS) / PXS, W + 40, 220);
    // flashes of the war on the surface
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const ph = (t * 0.7 + i * 0.37) % 1; if (ph > 0.18) continue;
      const fx = hash(Math.floor(t * 0.7 + i * 0.37) * 7 + i) * W, fy = y + 110 + hash(i * 3 + Math.floor(t * 0.7)) * 90;
      if (fy < H) { ctx.globalAlpha = 1 - ph / 0.18; pxGlow(fx, fy, 6, 'rgba(255,170,90,0.8)'); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  deepTile('space_near', DEEP_K);
  if (artOk('space_glow')) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.3 * Math.max(0, Math.sin(t * 2)) + 0.2 * skyMood; skyTile('space_glow', DEEP_K); ctx.restore(); }
  if (skyMood > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(60,0,30,' + (0.3 * skyMood).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalCompositeOperation = 'source-over'; }
  // the last of the air: the sky's blue thins to black over the first seconds
  const air = clamp(1 - bgT / 4, 0, 1);
  if (air > 0) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(20,40,90,' + (0.5 * air * air).toFixed(3) + ')'); g.addColorStop(1, 'rgba(90,150,230,' + (0.85 * air).toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  speedLines(a => 'rgba(220,230,255,' + a.toFixed(3) + ')');
}
// Stage 3: the corona
function drawCoronaBg() {
  ctx.fillStyle = '#1a0402'; ctx.fillRect(-20, -20, W + 40, H + 40);
  deepTile('sun_far', 0.07);
  // the surface boils: a slow throb of light and a heat wash from below
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.1 + 0.06 * Math.sin(t * 0.9); ctx.fillStyle = '#ff7a20'; ctx.fillRect(-20, -20, W + 40, H + 40);
  const g = ctx.createLinearGradient(0, H, 0, H * 0.4); g.addColorStop(0, 'rgba(255,120,40,0.25)'); g.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalCompositeOperation = 'source-over';
  // prominences: loops of fire rising off the surface and falling back
  for (let i = 0; i < 2; i++) {
    const per = 7 + i * 3, ph = ((t + i * 4) / per) % 1, slot = Math.floor((t + i * 4) / per);
    const cx = 60 + hash(slot * 13 + i) * 240, cy = ((hash(slot * 7 + i) * H * 0.8 + scroll * 0.07) % H), r = 26 + 22 * Math.sin(ph * Math.PI);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 * Math.sin(ph * Math.PI); ctx.fillStyle = '#ffb347';
    if (PIX) pxArc(cx, cy, r, Math.PI, TAU, 1.5);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // dim it so bullets read, then the comb nest drifts past in silhouette
  ctx.fillStyle = 'rgba(20,4,2,0.35)'; ctx.fillRect(-20, -20, W + 40, H + 40);
  deepTile('sun_near', DEEP_K);
  if (artOk('sun_glow')) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 3); skyTile('sun_glow', DEEP_K); ctx.restore(); }
  if (skyMood > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(80,10,0,' + (0.3 * skyMood).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalCompositeOperation = 'source-over'; }
  speedLines(a => 'rgba(255,200,150,' + a.toFixed(3) + ')');
}
// Stage 4: the heart. Everything swells on the beat.
let beatPulse = 0;
function heartBeat() { const per = 60 / 132, ph = (t % per) / per; return Math.exp(-ph * 9) + 0.5 * Math.exp(-Math.max(0, ph - 0.22) * 12) * (ph > 0.22 ? 1 : 0); }
function drawHeartBg() {
  beatPulse = heartBeat();
  ctx.fillStyle = '#0e0204'; ctx.fillRect(-20, -20, W + 40, H + 40);
  const sw = 1 + 0.02 * beatPulse;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sw, sw); ctx.translate(-W / 2, -H / 2);
  deepTile('vein_far', 0.12);
  ctx.restore();
  // the red tide: cells streaming down the vessel, faster on each beat
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const k = 0.6 + hash(i * 3.3) * 0.9, y = ((hash(i * 1.7) * (H + 60) + scroll * k * 0.5 + t * 30 * k) % (H + 60)) - 30, x = hash(i * 8.1) * W + Math.sin(t + i) * 6;
    ctx.globalAlpha = 0.25 + 0.35 * beatPulse; ctx.fillStyle = i % 4 ? '#a01828' : '#ff5a6e';
    if (PIX) pxDisc(x, y, 1.5 + (i % 3)); else ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 0.12 * beatPulse; ctx.fillStyle = '#ff2040'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(10,2,4,0.45)'; ctx.fillRect(-20, -20, W + 40, H + 40);
  deepTile('vein_near', DEEP_K);
  if (artOk('vein_glow')) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + 0.6 * beatPulse; skyTile('vein_glow', DEEP_K); ctx.restore(); }
  speedLines(a => 'rgba(255,170,190,' + a.toFixed(3) + ')');
}
function drawDeepBackground() {
  if (stageN === 2) drawOrbit(); else if (stageN === 3) drawCoronaBg(); else drawHeartBg();
}

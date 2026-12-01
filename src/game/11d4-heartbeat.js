// ---------- heartbeat grafts (Dec 1, Pat: one graft twist per stage; Stage 4's is the heartbeat) ----------
// Inside the heart everything keeps time, and now so does your shell: a graft made on the beat lands already
// ripe. A thin red ring closes on your ship each beat so you can feel the timing; slip off a seed as it meets.
const HB_EARLY = 0.05, HB_LATE = 0.07;   // seconds either side of the beat that still count
let hbN = 0, hbFlash = 0;
function hbPhase() { return (t % BEAT) / BEAT; }
function onHeartBeat() { if (stageN !== 4) return false; const s = (t % BEAT); return s < HB_LATE || s > BEAT - HB_EARLY; }
// called from addGraft: a beat graft is ripe the moment it lands
function hbGraft(g) {
  if (!onHeartBeat()) return;
  g.age = RIPE_TIME; g.beat = true; hbN++; hbFlash = 1;
  spark(player.x, player.y, 3, '#ff9a9a', 70);
  if (gate('hbGraft', 70)) { tone(62, 0.12, 'sine', 0.09); tone(124, 0.06, 'triangle', 0.035); }
  if (hbN === 1 || hbN % 12 === 0) popup(player.x, player.y - 34, hbN === 1 ? 'ON THE BEAT: RIPE' : 'ON THE BEAT x' + hbN, '#ff9a9a');
}
function updateHeartbeat(dt) { hbFlash = Math.max(0, hbFlash - dt * 4); }
// the closing ring: it shrinks onto the shell and flashes as the beat lands
function drawHeartbeat() {
  if (stageN !== 4 || state !== 'play' || !player.alive || player.enter > 0) return;
  const ph = hbPhase(), u = ph > 0.5 ? (ph - 0.5) * 2 : 0, R = 46 - 22 * u;
  if (u > 0) { ctx.fillStyle = 'rgba(255,80,100,' + (0.25 + 0.5 * u).toFixed(2) + ')'; hbRing(player.x, player.y, R, 1.5); }
  const hit = onHeartBeat() ? 1 : 0;
  if (hit || hbFlash > 0) { ctx.fillStyle = 'rgba(255,170,170,' + Math.min(0.9, 0.5 * hit + 0.6 * hbFlash).toFixed(2) + ')'; hbRing(player.x, player.y, 24, 2); }
}
// a ring of pixel dots (the recorder and the game both draw it from rectangles)
function hbRing(x, y, r, s) {
  const n = Math.max(16, Math.round(r * 1.1));
  for (let i = 0; i < n; i++) { const a = i * TAU / n; ctx.fillRect(Math.round(x + Math.cos(a) * r - s / 2), Math.round(y + Math.sin(a) * r * 0.92 - s / 2), Math.ceil(s), Math.ceil(s)); }
}

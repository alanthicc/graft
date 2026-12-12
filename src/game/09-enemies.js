// ---------- enemies ----------
function drone(x0, o) {
  o = o || {};
  return spawn({ type: 'drone', x: x0, y: -20, x0, hp: 3, score: 100, vx: o.vx || 0, vy: o.vy || 120, amp: o.amp ?? 0, freq: o.freq ?? 2, shotT: 0.55 + (x0 / W) * 0.8, shots: o.shots ?? 1, fan: o.fan || 0, boxes: [[0, 0, 16]],   // Dec 7: 1.25x drone (was 13)
    update(e, dt) {
      e.t += dt; e.y += e.vy * dt; e.x = e.x0 + e.vx * e.t + Math.sin(e.t * e.freq) * e.amp;
      e.shotT -= dt;
      if (e.shots > 0 && e.shotT <= 0 && e.y > 30 && e.y < 380) {
        e.shots--; e.shotT = 0.9;
        // Dec 9 (graze lines): a fan drone throws one slow three-shot fan straight down instead of an aimed
        // rod — the same shape every run, so the pattern is deliberate and its leading edge is a line to ride
        if (e.fan) { for (const da of [-0.34, 0, 0.34]) eshotX(e.x, e.y + 8, Math.PI / 2 + da, 95, { look: 0 }); }
        else rod(e.x, e.y + 8, aim(e.x, e.y), 2, 105, 135);
      }
      if (e.y > H + 30 || e.x < -40 || e.x > W + 40) e.gone = true;
    }, draw: drawDrone });
}
function droneWave(side, n, o) {
  o = o || {};
  n = (n || 6) + heatExtra(n || 6);
  for (let i = 0; i < n; i++) later(i * 0.21, () => {   // Dec 7: 0.17 -> 0.21 so the 1.25x drones keep their gaps
    if (side === 'left') drone(50, { vx: 70, vy: 135, fan: o.fan });
    else if (side === 'right') drone(310, { vx: -70, vy: 135, fan: o.fan });
    else drone(180, { amp: 95, freq: 2.1, vy: 118, fan: o.fan });
  });
}
function sower(x, o) {
  o = o || {};
  // v46: a sower alone throws galaxies; a pair (sowerHelix) swing streams that twist round each other
  return spawn({ type: 'sower', x, y: -60, ty: o.ty || 120, hp: 18, score: 500, shotT: o.mode === 'helix' ? 0.8 : 0.9, alt: 0, mode: o.mode || 'galaxy', ph: o.ph || 0, red: !!o.red, lane: !!o.lane,
    // Dec 7: the seed-layer (1.25x): the round chamber, the engine block above it and the nose below (petals are armour)
    boxes: [[0, 0, 17], [0, -24, 11], [0, 22, 8]],
    update(e, dt) {
      e.t += dt;
      if (e.t < 8) e.y += (e.ty - e.y) * Math.min(1, dt * 2);
      else e.y -= 70 * dt;
      e.shotT -= dt;
      if (e.mode === 'helix') {
        while (e.shotT <= 0 && e.t > 0.8 && e.t < 8) {
          e.shotT += 0.07; e.alt++;
          if (e.alt % 14 === 1) sfx.sowerOpen(e.x);
          // Dec 1 (Pat, seeds and thorns): the braid. Once the thorns are on, both sowers throw both colours: where
          // the streams swing in and cross they are thorns, red knots down the middle, and the pink loops swing out
          // Dec 9 (graze lines): the lane — a slower stream (95) swinging narrower (±0.38), so the two streams
          // keep to their own halves and the middle is a clear lane to fly, grazing both inner edges; the red
          // knots still land where the streams cross
          const sw = Math.sin(e.t * 2.6 + e.ph), a = Math.PI / 2 + sw * (e.lane ? 0.38 : 0.55), red = thornsOn() && (e.x < 180 ? -1 : 1) * sw > 0.62;
          eshotX(e.x, e.y + 8, a, e.lane ? 95 : 118, red ? null : { look: 0 }, red);
        }
      } else if (e.mode === 'rose') {
        if (e.shotT <= 0 && e.t > 0.8 && e.t < 8) { e.shotT = 1.5; e.alt++; sfx.sowerOpen(e.x); roseThorn(e.x, e.y, 6, 72, 105, e.alt * TAU / 12); }
      } else if (e.shotT <= 0 && e.t > 0.8 && e.t < 8) {
        e.shotT = 1.15; e.alt++; sfx.sowerOpen(e.x);
        galaxy(e.x, e.y, e);
      }
      if (e.y < -70) e.gone = true;
    }, onDeath(e) { sfx.sowerDie(e.x); }, draw: drawSower });
}
// two sowers side by side, their streams in opposite rhythm: all pink before the thorns, a knotted braid after
// Dec 7: the 1.25x seed-layer is 71 wide, so the pair stand 112 apart (was 80) and don't overlap
function sowerHelix(ty, o) { o = o || {}; sower(124, { mode: 'helix', ph: 0, ty: ty || 108, lane: o.lane }); sower(236, { mode: 'helix', ph: Math.PI, ty: ty || 108, lane: o.lane }); }
function needler(x, delay, o) {
  o = o || {};
  const make = () => spawn({ type: 'needler', x, y: -24, ty: 110 + Math.abs(x - 180) * 0.6, hp: 6, score: 300, phase: 0, fan: o.fan || 0, volley: o.volley || 1, n: 0, boxes: [[0, 0, 15]],
    update(e, dt) {
      e.t += dt;
      if (e.phase === 0) { e.y += (e.ty - e.y) * Math.min(1, dt * 4); if (e.ty - e.y < 3) { e.phase = 1; e.t = 0; sfx.needlerAim(e.x); } }
      else if (e.phase === 1) {
        // Dec 9 (graze lines): the deep red wave — a fan needler throws one fan every 0.35s, volley deep, so
        // the wave is 3-5 rows deep with a readable gap between rows; a volley of 1 fires once and dives at
        // 0.7s, exactly as before, so single-shot needlers everywhere else are untouched
        if (e.t > 0.35 + e.n * 0.35 && e.n < e.volley) {
          e.n++; sfx.needlerFire(e.x);
          // Dec 7: the shot leaves the muzzle of the redrawn needler's long gun
          const my = e.y + 38;
          // Dec 9 (graze lines): needlers are the red-dart voice — fixed geometry, never aimed. A side needler
          // throws a slow red fan down-and-across so the two sides cross like scissors; one near the middle
          // threads a slow pink rod straight down, a line to ride along
          if (e.fan) {
            if (Math.abs(e.x - 180) < 45) rod(e.x, my, Math.PI / 2, 9, 85, 150, false, { look: 0 });
            // Dec 9 (graze lines): the red fan is 6 shots in a row, like the drone fan but wider — a spread
            // you can read as a fan, not a single dart
            else { const c = Math.PI / 2 + (e.x < 180 ? -0.45 : 0.45); for (let k = 0; k < 6; k++) eshotX(e.x, my, c + (k - 2.5) * 0.15, 105, null, true); }
          } else if (Math.abs(e.x - 180) < 45) rod(e.x, my, aim(e.x, my), 9, 92, 180, false, { look: 0 });
          // v46, the pincer: needlers out to the side fire long red rods that pass just beside you and close like
          // scissors; one near the middle threads a pink rod straight down the gap at you
          else { const tx = player.x + (e.x < 180 ? -34 : 34), ty = player.y + 30; rod(e.x, my, Math.atan2(ty - my, tx - e.x), 8, 150, 262, true); }
        }
        if (e.t > 0.35 + (e.volley - 1) * 0.35 + 0.35) { e.phase = 2; e.vx = e.x < 180 ? -190 : 190; e.vy = 210; sfx.needlerDive(e.x); }
      } else { e.x += e.vx * dt; e.y += e.vy * dt; if (e.y > H + 30 || e.x < -30 || e.x > W + 30) e.gone = true; }
    }, onDeath(e) { sfx.needlerDie(e.x); }, draw: drawNeedler });
  if (delay) later(delay, make); else make();
}
function needlerSquad(n, o) { n += heatExtra(2); for (let i = 0; i < n; i++) needler(40 + i * (280 / Math.max(1, n - 1)), i * 0.18, o); }
function bloom(x, o) {
  o = o || {};
  return spawn({ type: 'bloom', small: true, x, x0: x, y: -16, hp: 2, score: 50, boxes: [[0, 0, 17]],   // Dec 9: was 13, the spinning blades sat entirely outside the hitbox so shots passed through them; 17 covers the hub and the inner part of the blades, the tips stay outside
    // v46: a bloom bursts into a hoop, when shot or by itself once it is a little way down the screen
    popY: 150 + (x * 7) % 60, drift: o.drift || 68,
    update(e, dt) {
      e.t += dt; e.y += 62 * dt; e.x = e.x0 + Math.sin(e.t * 1.6) * 18;
      // v47: it winds up before it opens: the last 40 px it swells, glows and spins up (Pat: it just blanked out)
      e.wind = clamp(1 - (e.popY - e.y) / 40, 0, 1);
      e.sp = (e.sp ?? e.t * 2.2) + dt * 2.2 * (1 + e.wind * e.wind * 5);
      if (e.y > e.popY) { e.gone = true; bloomHoop(e); }
      if (e.y > H + 20) e.gone = true;
    },
    onDeath(e) { bloomHoop(e); },
    draw: drawBloom });
}
// Dec 9 (graze lines): a graze bloom drifts slower (56) so its rim is a line to ride; after the thorns the
// keyhole's red ring round its pink heart drifts at the same slower pace, so the pink/red read holds
function bloomHoop(e) { if (thornsOn()) keyhole(e.x, e.y, e.drift || 68); else hoop(e.x, e.y, 16, e.drift || 68, 10, false); bloomBurst(e); if (!sfx.bloomDie(e.x)) sfx.bloom(); }
// v47: the burst that carries the bloom into its ring: its petals fling open and fade as the seeds leave, over a
// white-pink flash and a shock ring, so the eye follows the bloom into the hoop instead of seeing it vanish
function bloomBurst(e) {
  const fr = Math.floor((e.sp ?? e.t * 2.2) / BLOOM_ARC * BLOOM_FR) % BLOOM_FR;
  parts.push({ kind: 'bpop', key: 'st_bloom_r' + fr, x: e.x, y: e.y, vx: 0, vy: 34, life: 0.32, max: 0.32, size: 1 });
  spark(e.x, e.y, 10, '#ff9cc8', 110); spark(e.x, e.y, 4, '#ffd27a', 70);
  wave(e.x, e.y, 0.45, 0.35);
}
// a line of blooms that sweeps across the screen, the other way each time
// Dec 9 (graze lines): a graze line spaces its blooms a little wider (0.32s) so the hoops read as separate
// rings to ride instead of one wash
let bloomFlip = 1;
function bloomLine(n, o) { o = o || {}; n += heatExtra(n); bloomFlip = -bloomFlip; for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0.5; later(i * (o.step || 0.28), () => bloom(180 + bloomFlip * (u - 0.5) * 260, o)); } }
function husk(x) {
  // v43 (Pat): on the ground below you, like the tanks: smaller, dimmer, and its shells climb up to you
  return spawn({ type: 'husk', ground: true, armor: true, x, y: -30, hp: 20, score: 1500, ringT: 1.2, thornT: 1.2, boxes: [[0, 0, 20 * GROUND_K]],
    update(e, dt) {
      e.t += dt; e.y += 58 * dt;
      if (e.y > 30 && e.y < 520) {
        e.ringT -= dt; e.thornT -= dt;
        if (e.ringT <= 0) {
          e.ringT = 2.2; e.alt = (e.alt || 0) + 1;
          if (e.alt % 2) { const off = gapOn(e.x, e.y, 10); for (let i = 1; i < 10; i++) groundShell(e.x, e.y, off + i * TAU / 10, 72, 4, false, 58); }
          else { const c = aim(e.x, e.y); for (let j = -1; j <= 1; j++) groundShell(e.x, e.y, c + j * 0.2, 110, 4, false, 58); }
          sfx.tankGun(e.x);
        }
        if (thornsOn() && e.thornT <= 0) { e.thornT = 1.7; const c = aim(e.x, e.y); groundShell(e.x, e.y, c - 0.08, 200, 3.2, true, 58); groundShell(e.x, e.y, c + 0.08, 200, 3.2, true, 58); }
      }
      if (e.y > H + 40) e.gone = true;
    }, draw: drawHusk });
}
let thornsFlag = false;
const thornsOn = () => thornsFlag;
// Stage 3 v2 (Pat, Dec 11): a playable copy of the Corona. On only while playing the v2 practice pick;
// every v2 change in the game is gated on this flag, and it is cleared on every other stage start.
let stageV2 = false;


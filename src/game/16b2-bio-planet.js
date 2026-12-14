const plEase = u => u < 0 ? 0 : u > 1 ? 1 : 1 - Math.pow(1 - u, 3);
// ---------- the infected planet (bio Stage 2 only) ----------
// Dec 13 (Pat picked the infected planet; his Gemini surface map; 1:42 PM "Yes" to turning clouds and a slow spin):
// a Blender globe (tools/art/blender/planet/) seen from high orbit, rendered big and shrunk, in 40 steps across the
// stage: it turns 30 degrees, its clouds drift faster than the ground, and it grows a little as we come down toward it.
// Neighbouring steps crossfade, so it moves without a visible jump. It sits in the far background (it slides with the
// side pan at half speed like the deep space layer) and is kept well under the bullets' brightness.
const BIO_PL_N = 20, BIO_PL_T = 200;
function bioPlanet() {
  if (!artOk('bio_pl_00')) return;
  const k = clamp(bgT / BIO_PL_T, 0, 1) * (BIO_PL_N - 1), i = Math.min(BIO_PL_N - 2, Math.floor(k)), f = k - i;
  const a = SPR['bio_pl_' + String(i).padStart(2, '0')], b = SPR['bio_pl_' + String(i + 1).padStart(2, '0')];
  ctx.drawImage(a.im, -45, 0, 450, 640);
  if (f > 0.01 && b) { ctx.globalAlpha = f; ctx.drawImage(b.im, -45, 0, 450, 640); ctx.globalAlpha = 1; }
}
// Dec 13 (Pat's Gemini prompt 3): the middle layers, between the planet and the fight. A giant bone tether rising from
// the planet slides in from the left before the Bone Warden and away after it, scrolling faster than the planet; single
// overgrown satellites drift down now and then. Both are nearer than the planet, so they slide further with the side
// pan (0.75 of the view instead of the far layers' half). Darkened in the cut (tools/art/fx/s2_tether_cut.py).
// Dec 14 (Pat: "Can the bone tower in the background sloooowly float closer"; 7:44 AM: "I kinda like where the bone
// tower was previously and how it eventually scrolled away. I just wanted it to loom closer while it was on screen"):
// it slides in and away as before, and while it is up it looms from 0.8x to 1.1x, stepping through sizes made in the
// cut (tools/art/fx/s2_teth_steps.py, 16b4-teth-steps.js) and crossfading neighbours briefly, never scaled here.
// Nearer, it scrolls faster and slides further with the side pan, as a nearer layer should.
const TETH_IN = 28, TETH_OUT = 84, TETH_NEAR = 89, SAT_SLOT = 13;
function bioTethZ() {
  const n = TETH_Z.length, k = clamp((bgT - TETH_IN) / (TETH_NEAR - TETH_IN), 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(k)), f = k - i;
  return { i, f: f < 0.7 ? 0 : (f - 0.7) / 0.3 };   // holds each size, then a short crossfade into the next
}
function bioMidLayers() {
  let nx = -(camPx() * 0.25); const q = v => Math.round(v * PXS) / PXS;
  if (artOk('bio_tz00') && typeof TETH_Z !== 'undefined' && bgT > TETH_IN && bgT < TETH_OUT + 5) {
    const slide = bgT < TETH_IN + 5 ? 1 - plEase((bgT - TETH_IN) / 5) : bgT > TETH_OUT ? plEase((bgT - TETH_OUT) / 5) : 0, z = bioTethZ();
    const len1 = Math.hypot(TETH_Z[4][1], TETH_Z[4][2]), fr = ((scroll * 0.22 / len1) % 1 + 1) % 1;   // the same place along the spine at every size
    const draw = (j, al) => {
      const [sz, vx, vy, ccx, ccy] = TETH_Z[j], T = SPR['bio_tz' + String(j).padStart(2, '0')], xA = -(camPx() * 0.25 * sz) + 70 - 300 * slide;
      ctx.globalAlpha = al;
      for (let k = -3; k <= 3; k++) {
        const cx = xA + (k + fr) * vx, cy = H / 2 + (k + fr) * vy;
        if (cy - ccy > H || cy + T.h - ccy < 0) continue;
        ctx.drawImage(T.im, q(cx - ccx), q(cy - ccy), T.w, T.h);
      }
      ctx.globalAlpha = 1;
    };
    draw(z.i, 1); if (z.f > 0.01) draw(z.i + 1, z.f);
  } else if (artOk('bio_teth') && bgT > TETH_IN && bgT < TETH_OUT + 5) {
    const slide = bgT < TETH_IN + 5 ? 1 - plEase((bgT - TETH_IN) / 5) : bgT > TETH_OUT ? plEase((bgT - TETH_OUT) / 5) : 0;
    if (artOk('bio_tethA')) {
      // Dec 13 2:39 PM (Pat: "scroll at a bit of an angle"): the spine leans (made leaned in the cut, never turned here)
      // and its copies run along the lean, so it slides down and to the left as we fly up it.
      const T = SPR.bio_tethA, len = Math.hypot(TETH_V[0], TETH_V[1]), fr = ((scroll * 0.22 / len) % 1 + 1) % 1;
      const xA = nx + 70 - 300 * slide;
      for (let k = -2; k <= 2; k++) {
        const cx = xA + (k + fr) * TETH_V[0], cy = H / 2 + (k + fr) * TETH_V[1];
        if (cy - TETH_C[1] > H || cy + T.h - TETH_C[1] < 0) continue;
        ctx.drawImage(T.im, q(cx - TETH_C[0]), q(cy - TETH_C[1]), T.w, T.h);
      }
    } else {
      const T = SPR.bio_teth, th = T.h, x = q(nx - 30 - 200 * slide), y = q(((scroll * 0.22) % th + th) % th);
      for (let yy = y - th; yy < H; yy += th) ctx.drawImage(T.im, x, yy, T.w, th);
    }
  }
  if (artOk('bio_sat0')) for (let s = Math.floor(bgT / SAT_SLOT) - 1; s <= Math.floor(bgT / SAT_SLOT); s++) {
    if (s < 1 || hash(s * 3.7) < 0.25) continue;                 // now and then, not on a beat
    const S = SPR['bio_sat' + Math.floor(hash(s * 1.9) * 4)], age = bgT - s * SAT_SLOT;
    const tethUp = s * SAT_SLOT > TETH_IN - 4 && s * SAT_SLOT < TETH_OUT + 4;
    const x0 = tethUp ? 200 + hash(s * 5.1) * 150 : -30 + hash(s * 5.1) * 360;
    const y = age * 52 - S.h, x = x0 + (hash(s * 8.3) - 0.5) * 30 * age / SAT_SLOT;
    if (y > H) continue;
    ctx.drawImage(S.im, q(nx + x - S.w / 2), q(y), S.w, S.h);
  }
}
// Dec 13 (Pat's Gemini prompt 4): the near layer, close debris (bone shards, torn cloth, hair, scorched plates) rushing
// past. Still behind every ship and bullet, cut dark, and only one or two on screen at a time; it slides with the full
// side pan (it is nearest). 2:39 PM (Pat: "more dynamic floating directions"): each piece takes its own heading (most
// fall at a slant, some cut across from a side) and many tumble, stepping through turn frames made every 45 degrees in
// the cut (bio_debNNr1..), so nothing is turned in the game. 6:50 PM (Pat: "flys maybe a little too fast sometimes, and the
// pieces that are turning need more turning frames"): top speed cut from 540 to 400, and only the smaller pieces tumble,
// stepping a frame every 15 degrees (24 frames) at up to about two thirds of a turn a second; big pieces just drift.
const DEB_N = 24, DEB_SLOT = 1.1, DEB_F = 24;
function bioNearLayer() {
  if (!artOk('bio_deb00')) return;
  const nx = -(camPx() * 0.5), q = v => Math.round(v * PXS) / PXS;
  for (let s = Math.floor(bgT / DEB_SLOT) - 4; s <= Math.floor(bgT / DEB_SLOT); s++) {
    if (s < 2 || hash(s * 2.3 + 7) < 0.35) continue;
    const id = 'bio_deb' + String(Math.floor(hash(s * 4.1) * DEB_N)).padStart(2, '0'), age = bgT - s * DEB_SLOT;
    const v = 230 + hash(s * 6.7) * 170, side = hash(s * 1.7) < 0.22;
    let x, y, vx, vy;
    if (side) {                                         // cuts across from one side, drifting down a little
      const dir = hash(s * 5.9) < 0.5 ? 1 : -1, a = (0.15 + hash(s * 7.7) * 0.35);
      vx = dir * v * Math.cos(a); vy = v * Math.sin(a);
      x = (dir > 0 ? -100 : W + 100) + vx * age; y = -40 + hash(s * 9.3) * 360 + vy * age;
    } else {                                            // falls at a slant, up to about 40 degrees either way
      const a = (hash(s * 5.9) - 0.5) * 1.4;
      vx = v * Math.sin(a); vy = v * Math.cos(a);
      x = -60 + hash(s * 9.3) * 480 - vx * 0.6 + vx * age; y = -60 + vy * age;
    }
    if (y > H + 80 || x < -200 || x > W + 200) continue;
    const tumbles = !!SPR[id + 'r1'], spin = !tumbles || hash(s * 8.1) < 0.2 ? 0 : (hash(s * 3.9) < 0.5 ? -1 : 1) * (0.25 + hash(s * 6.1) * 0.4);   // turns a second
    const fi = tumbles ? ((Math.floor((hash(s * 2.9) + spin * age) * DEB_F) % DEB_F) + DEB_F) % DEB_F : 0, S = SPR[fi ? id + 'r' + fi : id] || SPR[id];
    if (hash(s * 3.3) < 0.5) ctx.drawImage(S.im, q(nx + x - S.w / 2), q(y - S.h / 2), S.w, S.h);
    else { ctx.save(); ctx.translate(q(nx + x + S.w / 2), q(y - S.h / 2)); ctx.scale(-1, 1); ctx.drawImage(S.im, 0, 0, S.w, S.h); ctx.restore(); }
  }
}

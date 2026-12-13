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
const TETH_IN = 28, TETH_OUT = 84, SAT_SLOT = 13;
function bioMidLayers() {
  const nx = -(camPx() * 0.25), q = v => Math.round(v * PXS) / PXS;
  if (artOk('bio_teth') && bgT > TETH_IN && bgT < TETH_OUT + 5) {
    const T = SPR.bio_teth, th = T.h, slide = bgT < TETH_IN + 5 ? 1 - plEase((bgT - TETH_IN) / 5) : bgT > TETH_OUT ? plEase((bgT - TETH_OUT) / 5) : 0;
    const x = q(nx - 30 - 200 * slide), y = q(((scroll * 0.22) % th + th) % th);
    for (let yy = y - th; yy < H; yy += th) ctx.drawImage(T.im, x, yy, T.w, th);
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
// side pan (it is nearest). Pieces may be mirrored, never rotated (one pixel size).
const DEB_N = 24, DEB_SLOT = 1.1;
function bioNearLayer() {
  if (!artOk('bio_deb00')) return;
  const nx = -(camPx() * 0.5), q = v => Math.round(v * PXS) / PXS;
  for (let s = Math.floor(bgT / DEB_SLOT) - 2; s <= Math.floor(bgT / DEB_SLOT); s++) {
    if (s < 2 || hash(s * 2.3 + 7) < 0.35) continue;
    const S = SPR['bio_deb' + String(Math.floor(hash(s * 4.1) * DEB_N)).padStart(2, '0')], age = bgT - s * DEB_SLOT;
    const v = 380 + hash(s * 6.7) * 160, y = age * v - S.h, x = -60 + hash(s * 9.3) * 480;
    if (y > H) continue;
    if (hash(s * 3.3) < 0.5) ctx.drawImage(S.im, q(nx + x - S.w / 2), q(y), S.w, S.h);
    else { ctx.save(); ctx.translate(q(nx + x + S.w / 2), q(y)); ctx.scale(-1, 1); ctx.drawImage(S.im, 0, 0, S.w, S.h); ctx.restore(); }
  }
}

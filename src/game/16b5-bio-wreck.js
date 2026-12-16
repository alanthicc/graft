// ---------- the Ossuary's wreck (bio Stage 2 only) ----------
// Dec 15 overnight (Claude, under Pat's playground mandate; reversible): when the Ossuary falls as the mid-boss, its
// hull doesn't just vanish under the white flash. A dark copy of it in its death state — chest plates blown,
// flesh exposed, shear wounds wine-dark — is left in the middle layer and sinks toward the planet: it drifts
// down and away, steps down through smaller sizes
// made at art size (never scaled in the draw, so the one pixel size holds), its seams cool from amber to nothing, and
// it fades out among the satellites. It stays far darker than any bullet and slides with the side pan like the tether.
// The fight you just won stays on screen for a while, the way a big kill stays in the scenery.
const WRECK_EMBERS = [[140, 160], [121, 174], [100, 160], [96, 210], [146, 210], [121, 240]];   // on the hull, clear of the parts it sheds
const WRECK_STEPS = [1, 0.74, 0.54, 0.4, 0.3], WRECK_LEN = 22, WRECK_AT = [0, 2.2, 5.5, 9.5, 14];
let bioWreckS = null, bioWreckArt = null;
function bioWreckStart(e) {
  if (!bioLook || stageN !== 2 || !artOk('bio_b4')) return;
  bioWreckS = { t0: bgT, x: e.x, y: e.y, cut: Object.keys(e.shear || {}) };
  bioEclipseStart();   // Dec 16: eclipse crosses in the wreck hush, settlement lights go dark below
  bioWreckArt = null;   // made on first draw, with this fight's cuts
}
function bioWreckMake(cut) {
  const S = SPR.bio_b4, out = [];
  for (const k of WRECK_STEPS) {
    const w = Math.max(2, Math.round(S.w * k)), h = Math.max(2, Math.round(S.h * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    // Dec 16 (Pat: "there is a cutout where its chest is. It needs to be the sprite with the exposed
    // chest that falls"): composite the death state the fight ended in — flesh underlayer, damaged
    // base over it, both chest plates already blown off (osDying) so no plates drawn. The plain
    // bio_b4 hull has neither the exposed chest nor the damage.
    if (artOk('bio_os_F') && artOk('bio_osd_B')) { x.drawImage(SPR.bio_os_F.im, 0, 0, w, h); x.drawImage(SPR.bio_osd_B.im, 0, 0, w, h); }
    else x.drawImage(artOk('bio_os_dmg') ? SPR.bio_os_dmg.im : S.im, 0, 0, w, h);
    // the shoulders it lost are gone from the wreck too (edge notches). The keel polygon is NOT
    // cut: it sits over the chest, and cutting it punched the transparent hole Pat saw — the
    // exposed flesh fills that whole region now, which is the sprite he asked to see fall.
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
    for (const s of OS_SHEAR) if (s.k !== 'KL' && cut.includes(s.k)) { x.beginPath(); s.P.forEach(([u, v], i) => (i ? x.lineTo : x.moveTo).call(x, u * w / S.w, v * h / S.h)); x.closePath(); x.fill(); }
    // burnt dark: the shape and a trace of its light, well under the bullets; a touch lighter
    // than before so the exposed chest flesh still reads as it falls
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(9,6,13,0.78)'; x.fillRect(0, 0, w, h);
    out.push({ im: c, w, h });
  }
  return out;
}
function bioWreck() {
  const s = bioWreckS;
  if (!s) return;
  if (!bioLook || stageN !== 2 || bgT < s.t0 - 0.5) { bioWreckS = bioWreckArt = null; return; }
  const a = bgT - s.t0;
  if (a > WRECK_LEN) { bioWreckS = bioWreckArt = null; return; }
  if (!bioWreckArt) { try { bioWreckArt = bioWreckMake(s.cut); } catch (err) { bioWreckArt = []; } }
  if (!bioWreckArt.length) return;
  const q = v => Math.round(v * PXS) / PXS, nx = -(camPx() * 0.25);
  // which size: hold each, then a short crossfade into the next (the tether's way)
  let i = 0; while (i < WRECK_AT.length - 1 && a >= WRECK_AT[i + 1]) i++;
  const nxt = i + 1 < WRECK_AT.length ? WRECK_AT[i + 1] : Infinity, f = nxt - a < 0.6 ? 1 - (nxt - a) / 0.6 : 0;
  // it sinks: down and toward the middle, slowing as it goes
  const u = 1 - Math.pow(1 - Math.min(1, a / WRECK_LEN), 2);
  const cx = nx + s.x + (180 - s.x) * 0.4 * u, cy = s.y + 34 + 230 * u;
  const fade = (a < 0.4 ? a / 0.4 : 1) * (a > WRECK_LEN - 5 ? (WRECK_LEN - a) / 5 : 1);
  const draw = (j, al) => { const W2 = bioWreckArt[j]; if (!W2 || al <= 0.01) return; ctx.globalAlpha = al * fade; ctx.drawImage(W2.im, q(cx - W2.w / 2), q(cy - W2.h / 2), W2.w, W2.h); };
  draw(i, 1 - f * 0.5); if (f > 0) draw(i + 1, f);
  ctx.globalAlpha = 1;
  // its seams cool: a few dim embers that die out over the first seconds
  const heat = Math.max(0, 1 - a / 9) * fade, k = WRECK_STEPS[i];
  if (heat > 0.02) for (let j = 0; j < WRECK_EMBERS.length; j++) {
    const [eu, ev] = WRECK_EMBERS[j], fl = 0.55 + 0.45 * Math.sin(t * (5 + j) + j * 1.7);
    glowDot(q(cx + (eu - 121) * k), q(cy + (ev - 165.5) * k), 3 + 2 * k, 'rgba(255,150,70,' + (0.22 * heat * fl).toFixed(3) + ')');
  }
}

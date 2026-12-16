// BREATH (Dec 14 overnight, Claude, issue #1 idea B; bio Stage 2 only): the stage song breathes with the timeline.
// When a hush starts (popQuietT > 0), the recorded stage song is muffled through a low-pass and dips a little;
// when the heavy that the hush makes room for arrives (bioHeavyLoad rises), it opens again in a short sweep, so
// the entry lands like a drop. Any hush that ends without a new heavy opens it too. The filter is spliced into the
// recorded-song bus the first time the bio stage needs it, and every other stage and screen leaves it fully open.
const BREATH = { on: false, load0: 0, lp: null, dip: null, done: false };
function breathNodes() {
  if (BREATH.lp || typeof actx === 'undefined' || !actx || !rec) return BREATH.lp;
  const bus = recBus(); if (!bus) return null;
  try {
    const lp = actx.createBiquadFilter(), dip = actx.createGain();
    lp.type = 'lowpass'; lp.Q.value = 0.8; lp.frequency.value = actx.sampleRate / 2 - 100; dip.gain.value = 1;
    if (rec.lp) { rec.lp.disconnect(); rec.lp.connect(lp); } else { bus.disconnect(); bus.connect(lp); } lp.connect(dip); dip.connect(master);   // Q9: BREATH stacks after rec.lp
    BREATH.lp = lp; BREATH.dip = dip;
  } catch (e) { return null; }
  return BREATH.lp;
}
function breathSet(muffle, sweep) {   // sweep = ramp seconds (Q8 banner uses 0.25 in, 0.9 out)
  if (BREATH.on === muffle) return;
  BREATH.on = muffle;
  const lp = breathNodes(); if (!lp) return;
  const at = actx.currentTime, f = lp.frequency, g = BREATH.dip.gain, top = actx.sampleRate / 2 - 100;
  try {
    f.cancelScheduledValues(at); f.setValueAtTime(Math.max(200, f.value), at);
    g.cancelScheduledValues(at); g.setValueAtTime(g.value, at);
    if (muffle) { const r = sweep || 0.6; f.exponentialRampToValueAtTime(750, at + r); g.linearRampToValueAtTime(0.72, at + r); }
    else { f.exponentialRampToValueAtTime(top, at + (sweep || 0.9)); g.linearRampToValueAtTime(1, at + (sweep || 0.9) * 0.6); }
  } catch (e) {}
}
function bioBreathTick(dt) {
  const bio = bioLook && stageN === 2 && state === 'play' && !bossRef && !victory && !talk;
  if (!bio) { if (BREATH.on) breathSet(false, 0.5); return; }
  if (popQuietT <= 0) { BREATH.done = false; popQuietNoBreath = false; }
  const bd = banner && banner.dip && banner.t < banner.dur;   // Q8: dip lands with the LASERS banner
  if (bd) { if (!BREATH.on) breathSet(true, 0.25); BREATH.done = true; return; }
  if (BREATH.on && BREATH.done && popQuietT <= 0) { breathSet(false, 0.9); return; }
  if (!BREATH.on) {
    if (popQuietT > 0.6 && !BREATH.done && !popQuietNoBreath) { BREATH.load0 = bioHeavyLoad(); breathSet(true); }
    return;
  }
  if (bioHeavyLoad() > BREATH.load0 + 0.3) { BREATH.done = true; breathSet(false, 0.35); }   // the heavy is here: open fast
  else if (popQuietT <= 0) breathSet(false, 0.9);                     // the hush ran out on its own
}
